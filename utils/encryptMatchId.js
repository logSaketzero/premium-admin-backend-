const crypto = require("crypto");

const encryptMatchId = (id) => {
  if (!process.env.SECRET_KEY) throw new Error("Missing SECRET_KEY for encryption");
  const secretKey = crypto
    .createHash("sha256")
    .update(process.env.SECRET_KEY)
    .digest("base64")
    .substr(0, 32);
  const iv = Buffer.alloc(16, 0);
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(secretKey), iv);
  let encrypted = cipher.update(String(id), "utf8", "hex");
  encrypted += cipher.final("hex");
  return encrypted;
};

module.exports = encryptMatchId;

