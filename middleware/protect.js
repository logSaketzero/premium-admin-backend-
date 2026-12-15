const jwt = require("jsonwebtoken"); // used to verify token
const AppError = require("../errors/AppError"); // custom error

// 🔹 Middleware to check access token
module.exports = (req, _res, next) => {
  try {
    // 🔹 Get Authorization header from request
    const authHeader = req.headers.authorization;

    // 🔹 Check if token is missing or not in "Bearer token" format
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError("Authorization token is required", 401);
    }

    // 🔹 Extract token (remove "Bearer ")
    const token = authHeader.split(" ")[1];

    // 🔹 Check if secret key is available
    if (!process.env.JWT_SECRET) {
      throw new AppError("JWT configuration is missing", 500);
    }

    // 🔹 Verify token (check if valid, not expired, created by server)
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 🔹 Check token type (must be access token, not refresh token)
    if (decoded.type !== "access") {
      throw new AppError("Invalid access token", 401);
    }

    // 🔹 Save user info in request (so next API can use it)
    req.user = {
      id: decoded.id
    };

    // 🔹 Token is valid → allow request to go next
    return next();

  } catch (error) {

    // 🔹 If error is already our custom error → send it directly
    if (error instanceof AppError) {
      return next(error);
    }

    // 🔹 If any other error → send safe message
    return next(new AppError("Invalid or expired access token", 401));
  }
};
