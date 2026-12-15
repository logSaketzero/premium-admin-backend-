const permissionModel = require("../models/permissionModel");
const { SUPER_ADMINS } = require("../config/superAdmins");
const AppError = require("../errors/AppError");

/*
| `permissionName` may be a single permission string, or an array of
| permission names -- when given an array, the admin needs ANY ONE of them
| (not all). Useful for routes covering several independently-grantable
| sub-permissions (e.g. the dashboard's per-card permissions) where requiring
| one specific "master" permission would lock out an admin who was only
| given one of the individual ones.
*/
const requirePermission = (permissionName) => async (req, _res, next) => {
  try {
    const userId = Number(req.user?.id);

    if (SUPER_ADMINS.includes(userId)) {
      return next();
    }

    const required = Array.isArray(permissionName) ? permissionName : [permissionName];
    const permissions = await permissionModel.getPermissionsByAdminId(userId);
    const hasAny = required.some((name) => permissions.includes(name));
    if (!hasAny) {
      throw new AppError("You do not have permission to access this resource", 403);
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = requirePermission;
