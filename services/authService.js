const bcrypt = require("bcrypt"); // used to hash & compare passwords
const jwt = require("jsonwebtoken"); // used to generate tokens (access + refresh)
const adminModel = require("../models/AdminModel"); // DB model for admin/user
const permissionModel = require("../models/permissionModel");
const AppError = require("../errors/AppError"); // custom error handler
const { getRedisClient } = require("../config/redis"); // Redis connection
const crypto = require("crypto");
const { SUPER_ADMINS } = require("../config/superAdmins");

// 🔹 Prefix for storing user data in Redis (example: user:jaishiv)
const USER_CACHE_PREFIX = "user:";

// 🔹 Prefix for storing refresh token in Redis (example: refresh:40)
const REFRESH_TOKEN_PREFIX = "refresh:";

// 🔹 Access token expiry time (default = 1 hour)
// Used for API authentication (short life for security)
const ACCESS_TOKEN_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1hr";

// 🔹 Refresh token expiry time (default = 7 days)
// Used to generate new access tokens (long life for persistent login)
const REFRESH_TOKEN_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || "7d";

// 🔹 Redis TTL (Time To Live) for refresh token in seconds
// Default = 7 days → 7 * 24 * 60 * 60 = 604800 seconds
// After this time, Redis will automatically delete the token
const REFRESH_TOKEN_TTL_SECONDS =
Number(process.env.JWT_REFRESH_TTL_SECONDS) || 7 * 24 * 60 * 60;

// 🔹 Number of salt rounds for bcrypt hashing
// Controls password security (higher = more secure but slower)
// Default = 10 (recommended balance)
const BCRYPT_SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

// Remove sensitive data before sending user to frontend
const sanitizeUser = (user) => ({
  id: user.id,
  user_name: user.user_name,
  name: user.name,
  email: user.email,
  status: user.status,
  is_type: user.is_type
});

// 🔹 This function extracts login fields from request body
const getLoginFields = (payload = {}) => ({

  // 🔹 Get username:
  // If payload.user_name exists → use it
  // Else use payload.username
  userName: payload.user_name ?? payload.username,

  // 🔹 Get password:
  // If payload.user_password exists → use it
  // Else use payload.password
  password: payload.user_password ?? payload.password

  // 🔹 Get user type (role):
  // If payload.is_type exists → use it
  // Else use payload.userType
});

// Check if JWT_SECRET is configured
const validateJwtConfiguration = () => {
  if (!process.env.JWT_SECRET) {
    throw new AppError("JWT configuration is missing", 500);
  }
};

// Validate login request fields
// 🔹 This function checks if login data is valid
const validateLoginPayload = (payload = {}) => {

  // 🔹 Extract fields (supports old + new format)
  const { userName, password } = getLoginFields(payload);

  // 🔹 Check username
  // If missing OR not string OR empty → throw error
  if (!userName || typeof userName !== "string" || !userName.trim()) {
    throw new AppError("user_name is required", 400);
  }

  // 🔹 Check password
  // If missing OR not string OR empty → throw error
  if (!password || typeof password !== "string" || !password.trim()) {
    throw new AppError("user_password is required", 400);
  }

  // 🔹 Check user type (role)
  // If undefined, null, or empty → throw error
};

// 🔹 Function to validate refresh token request
const validateRefreshTokenPayload = (payload = {}) => {

  // 🔹 Check if:
  // 1. refreshToken exists
  // 2. refreshToken is a string
  // 3. refreshToken is not empty (after trimming spaces)
  if (
    !payload.refreshToken ||
    typeof payload.refreshToken !== "string" ||
    !payload.refreshToken.trim()
  ) {
    // 🔹 If any condition fails → throw error (bad request)
    throw new AppError("refreshToken is required", 400);
  }
};

// 🔹 Function to validate change password request
const validateChangePasswordPayload = (payload = {}) => {

  // 🔹 Check old password
  // 1. Must exist
  // 2. Must be a string
  // 3. Must not be empty
  if (
    !payload.oldPassword ||
    typeof payload.oldPassword !== "string" ||
    !payload.oldPassword.trim()
  ) {
    // 🔹 If invalid → throw error
    throw new AppError("oldPassword is required", 400);
  }

  // 🔹 Check new password
  // 1. Must exist
  // 2. Must be a string
  // 3. Must not be empty
  if (
    !payload.newPassword ||
    typeof payload.newPassword !== "string" ||
    !payload.newPassword.trim()
  ) {
    // 🔹 If invalid → throw error
    throw new AppError("newPassword is required", 400);
  }
};

// Check if stored password is bcrypt hash
const isBcryptHash = (value = "") => {
  return /^\$2[aby]\$/.test(value); // regex to check bcrypt format
};

// 🔹 Function to check if entered password is correct
// const verifyPassword = async (plainPassword, storedPassword) => {

//   // 🔹 If no password found in DB → return false
//   if (!storedPassword) {
//     return false;
//   }

//   // 🔹 Check if stored password is a valid bcrypt hash
//   // If not → something is wrong → return false
//   if (!isBcryptHash(storedPassword)) {
//     return false;
//   }

//   // 🔹 Compare entered password with hashed password
//   // Returns true (match) or false (not match)
//   return bcrypt.compare(plainPassword, storedPassword);
// };

const verifyPassword = async (plainPassword, storedPassword) => {
  if (!storedPassword) {
    return {
      valid: false,
      migrate: false
    };
  }

  // BCrypt user
  if (isBcryptHash(storedPassword)) {
    const isValid = await bcrypt.compare(
      plainPassword,
      storedPassword
    );

    return {
      valid: isValid,
      migrate: false
    };
  }

  // MD5 user
  const md5Password = crypto
    .createHash("md5")
    .update(plainPassword)
    .digest("hex");

  return {
    valid: md5Password === storedPassword,
    migrate: md5Password === storedPassword
  };
};

// 🔹 Function to create access token (short-lived)
const signAccessToken = (user) => {
  return jwt.sign(
    {
      // 🔹 Data stored inside token (payload)
      id: user.id,           // user id
      role: user.is_type,   // user role (Admin/User)
      type: "access"        // token type (important for validation)
    },

    process.env.JWT_SECRET, // 🔹 secret key (used to sign token)
    {
      // 🔹 Token expiry time (e.g. 1h)
      expiresIn: ACCESS_TOKEN_EXPIRES_IN
    }
  );
};

// 🔹 Function to create refresh token (long-lived)
const signRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      role: user.is_type,
      type: "refresh"
    },
    process.env.JWT_SECRET,
    {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN
    }
  );
};

// 🔹 Function to create Redis key for storing refresh token
const getRefreshTokenKey = (userId) => {

  // 🔹 Combine prefix + userId
  // Example: "refresh:" + 40 → "refresh:40"
  return `${REFRESH_TOKEN_PREFIX}${userId}`;
};

// 🔹 Function to delete cached user data from Redis
const deleteCachedUser = async (username) => {

  // 🔹 Get Redis client (connection)
  const redisClient = getRedisClient();

  // 🔹 If Redis is not connected → do nothing
  if (!redisClient?.isOpen) {
    return;
  }

  try {
    // 🔹 Delete user data from Redis
    // Example key: "user:jaishiv"
    await redisClient.del(`${USER_CACHE_PREFIX}${username}`);

  } catch (error) {

    // 🔹 If error happens → log it (for debugging)
    console.error("Failed to delete user from Redis cache:", error.message);
  }
};

// 🔹 Function to store refresh token in Redis
const storeRefreshToken = async (userId, refreshToken) => {

  // 🔹 Get Redis connection
  const redisClient = getRedisClient();

  // 🔹 If Redis is not connected → throw error
  if (!redisClient?.isOpen) {
    throw new AppError("Redis is not available", 500);
  }

  try {
    // 🔹 Store refresh token in Redis
    // Key example: "refresh:40"
    // Value: refresh token (R1)
    // EX: expiry time (e.g. 7 days)
    await redisClient.set(getRefreshTokenKey(userId), refreshToken, {
      EX: REFRESH_TOKEN_TTL_SECONDS
    });

  } catch (error) {

    // 🔹 If something fails → throw error
    throw new AppError("Failed to store refresh token", 500);
  }
};

// Get stored refresh token from Redis
const getStoredRefreshToken = async (userId) => {
  const redisClient = getRedisClient();

  if (!redisClient?.isOpen) {
    throw new AppError("Redis is not available", 500);
  }

  try {
    return await redisClient.get(getRefreshTokenKey(userId));
  } catch (error) {
    throw new AppError("Failed to read refresh token", 500);
  }
};

// Delete refresh token (logout)
const deleteStoredRefreshToken = async (userId) => {
  const redisClient = getRedisClient();

  if (!redisClient?.isOpen) {
    throw new AppError("Redis is not available", 500);
  }

  try {
    await redisClient.del(getRefreshTokenKey(userId));
  } catch (error) {
    throw new AppError("Failed to delete refresh token", 500);
  }
};

// Get user for login from DB to ensure latest password is used
const getUserForLogin = async (username) => {
  const normalizedUsername = username.trim();

  return adminModel.findByUsername(normalizedUsername);
};

// 🔹 Function to verify refresh token
const verifyRefreshJwt = (refreshToken) => {
  try {
    // 🔹 Verify token using secret key
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    // 🔹 Check if token type is "refresh"
    // (to prevent using access token here)
    if (decoded.type !== "refresh") {
      throw new AppError("Invalid refresh token", 401);
    }

    // 🔹 If everything is correct → return decoded data
    return decoded;

  } catch (error) {

    // 🔹 If already our custom error → throw it
    if (error instanceof AppError) {
      throw error;
    }

    // 🔹 For any other error (expired, wrong token, etc.)
    throw new AppError("Invalid or expired refresh token", 401);
  }
};

class AuthService {
    async login(payload) {
        // 🔹 Check if JWT secret is configured
        validateJwtConfiguration();

        // 🔹 Validate login input (username, password, userType)
        validateLoginPayload(payload);

        // 🔹 Extract login fields (supports old + new format)
        const { userName, password } = getLoginFields(payload);

        // 🔹 Clean user type (remove extra spaces)

        // 🔹 Get user from database (latest data)
        const user = await getUserForLogin(userName);

        // 🔹 If user not found → invalid login
        if (!user) {
          throw new AppError("Invalid user_name or user_password", 401);
        }

        // 🔹 Check if user account is active
        if (String(user.status) !== "1") {
          throw new AppError("This account is inactive", 403);
        }

        // 🔹 Check if user role/type matches
        // 🔹 Verify password (compare input with hashed password in DB)
        // const isPasswordValid = await verifyPassword(password, user.user_password);

        // // 🔹 If password is wrong → invalid login
        // if (!isPasswordValid) {
        //   throw new AppError("Invalid user_name or user_password", 401);
        // }


          const passwordResult = await verifyPassword(
            password,
            user.user_password
          );

          if (!passwordResult.valid) {
            throw new AppError(
              "Invalid user_name or user_password",
              401
            );
          }


        
        // MD5 → BCrypt Migration
        if (passwordResult.migrate) {

          const bcryptHash = await bcrypt.hash(
            password,
            BCRYPT_SALT_ROUNDS
          );

          await adminModel.updatePassword(
            user.id,
            bcryptHash
          );

          // memory me bhi latest password update kar do
          user.user_password = bcryptHash;
        }

        // 🔹 Generate access token (short-lived)
        const accessToken = signAccessToken(user);

        // 🔹 Generate refresh token (long-lived)
        const refreshToken = signRefreshToken(user);

        // 🔹 Store refresh token in Redis (for session control)
        await storeRefreshToken(user.id, refreshToken);

        // 🔹 Determine if user is a super admin
        const isSuperAdmin = SUPER_ADMINS.includes(user.id);

        // 🔹 Return success response with tokens and safe user data
        return {
          success: true,
          message: "Login successful",
          accessToken,
          refreshToken,
          user: sanitizeUser(user), // remove sensitive fields like password
          isSuperAdmin
        };
    }

    async refreshToken(payload) {

  // 🔹 Check if JWT secret is configured
  validateJwtConfiguration();

  // 🔹 Validate refresh token input (must exist and be valid string)
  validateRefreshTokenPayload(payload);

  // 🔹 Get and clean incoming refresh token
  const incomingRefreshToken = payload.refreshToken.trim();

  // 🔹 Verify refresh token (check valid, not expired, correct type)
  const decodedToken = verifyRefreshJwt(incomingRefreshToken);

  // 🔹 Get stored refresh token from Redis using user id
  const storedRefreshToken = await getStoredRefreshToken(decodedToken.id);

  // 🔹 Compare incoming token with stored token
  // If not found or not matching → invalid session
  if (!storedRefreshToken || storedRefreshToken !== incomingRefreshToken) {
    throw new AppError("Refresh token is no longer valid", 401);
  }

  // 🔹 Generate new access token using user data from decoded token
  const accessToken = signAccessToken({
    id: decodedToken.id,
    is_type: decodedToken.role
  });

  // 🔹 Return new access token
  return {
    success: true,
    message: "Access token refreshed successfully",
    accessToken
  };
      }

    async logout(payload) {

  // 🔹 Check if JWT secret is configured
  validateJwtConfiguration();

  // 🔹 Validate refresh token input (must exist and be valid)
  validateRefreshTokenPayload(payload);

  // 🔹 Get and clean refresh token from request
  const incomingRefreshToken = payload.refreshToken.trim();

  // 🔹 Verify refresh token (check valid, not expired, correct type)
  const decodedToken = verifyRefreshJwt(incomingRefreshToken);

  // 🔹 Get stored refresh token from Redis using user id
  const storedRefreshToken = await getStoredRefreshToken(decodedToken.id);

  // 🔹 Check if token matches the one stored in Redis
  // If not found or not matching → invalid session
  if (!storedRefreshToken || storedRefreshToken !== incomingRefreshToken) {
    throw new AppError("Refresh token is no longer valid", 401);
  }

  // 🔹 Delete refresh token from Redis → this logs the user out
  await deleteStoredRefreshToken(decodedToken.id);

  // 🔹 Send success response
  return {
    success: true,
    message: "Logout successful"
  };
    }

    async changePassword(userId, payload) {

      // 🔹 Validate input (oldPassword & newPassword must be present)
      validateChangePasswordPayload(payload);

      // 🔹 Get user from database using userId
      const user = await adminModel.findById(userId);

      // 🔹 If user not found → throw error
      if (!user) {
        throw new AppError("User not found", 404);
      }

      // 🔹 Verify old password (compare input with stored hashed password)
      const isOldPasswordValid = await verifyPassword(
        payload.oldPassword.trim(),
        user.user_password
      );

      // 🔹 If old password is incorrect → throw error
      if (!isOldPasswordValid) {
        throw new AppError("Old password is incorrect", 401);
      }

      // 🔹 Hash the new password before saving (for security)
      const hashedPassword = await bcrypt.hash(
        payload.newPassword.trim(),
        BCRYPT_SALT_ROUNDS
      );

      // 🔹 Update new hashed password in database
      await adminModel.updatePassword(userId, hashedPassword);

      // 🔹 Delete cached user data from Redis (to avoid outdated data)
      await deleteCachedUser(user.user_name);

      // 🔹 Delete refresh token from Redis → logout user from all sessions
      await deleteStoredRefreshToken(userId);

      // 🔹 Send success response
      return {
        success: true,
        message: "Password changed successfully"
      };
    }

    async getMe(userId) {
      const user = await adminModel.findById(userId);
      if (!user) {
        throw new AppError("User not found", 404);
      }

      const permissions = await permissionModel.getPermissionsByAdminId(userId);

    return {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      permissions,
    };
  }
}
// Export service

module.exports = new AuthService();
