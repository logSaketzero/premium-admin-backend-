const crypto = require("crypto");
const AppError = require("../errors/AppError");

const digest = (value) => crypto.createHash("sha256").update(String(value)).digest();

// Only the Gaming Helper admin server, which knows PREMIUM_MOVE_SECRET, may call the move endpoints.
// Without a proper secret they are closed.
module.exports = (req, _res, next) => {
  const expected = String(process.env.PREMIUM_MOVE_SECRET || "").trim();
  const received = req.get("x-premium-move-secret") || "";
  if (expected.length < 32 || !crypto.timingSafeEqual(digest(received), digest(expected))) {
    return next(new AppError("Not allowed", 401));
  }
  return next();
};
