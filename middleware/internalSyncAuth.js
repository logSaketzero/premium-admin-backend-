const crypto = require("crypto");
const AppError = require("../errors/AppError");

module.exports = (req, _res, next) => {
  const received = req.get("X-Internal-Sync-Secret");
  const expected = process.env.INTERNAL_SYNC_SECRET || "local-development-secret";

  if (!received || received.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected))) {
    return next(new AppError("Invalid internal sync secret", 401));
  }

  return next();
};
