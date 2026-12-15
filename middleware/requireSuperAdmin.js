const { SUPER_ADMINS } = require("../config/superAdmins");
const AppError = require("../errors/AppError");

// Premium status controls access to the Premium product. This is deliberately
// independent of normal admin permissions: only configured Super Admins may
// grant or revoke it.
const requireSuperAdmin = (message) => (req, _res, next) => {
  const adminId = Number(req.user?.id);
  if (!SUPER_ADMINS.includes(adminId)) {
    return next(new AppError(message, 403));
  }
  return next();
};

// Default use (premium routes): router.patch(..., requireSuperAdmin, handler)
module.exports = requireSuperAdmin("Only a Super Admin can change premium status");
// Other actions: requireSuperAdmin.because("Only a Super Admin can ...")
module.exports.because = requireSuperAdmin;
