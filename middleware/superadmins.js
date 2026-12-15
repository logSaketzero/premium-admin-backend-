// middleware/superAdmin.js

const AppError = require("../errors/AppError");
const { SUPER_ADMINS } = require("../config/superAdmins");

// Use after `protect` (which sets req.user.id). Allows only the admin ids listed in config/superAdmins.js.
module.exports = (req, _res, next) => {
  if (!SUPER_ADMINS.includes(Number(req.user && req.user.id))) {
    return next(new AppError("Only super admins can do this", 403));
  }

  next();
};
