const permissionModel = require("../models/permissionModel");
const AppError = require("../errors/AppError");
const bcrypt = require("bcrypt");
const { SUPER_ADMINS } = require("../config/superAdmins");
const { DEPOSIT_LIST_SUPER_APPROVAL_PERMISSION } = require('../config/depositApproval');

// These rights change what every user sees (which engine reads deposit screenshots, who can approve as
// super admin), so unlike the other rights they can only be granted or revoked by a super admin. These
// endpoints themselves only check that the caller is logged in, so without this any admin could tick the
// box for themselves.
const OCR_ENGINE_RIGHT = "ocr_engine_access";
const DEPOSIT_LIST_SUPER_APPROVAL_RIGHT = DEPOSIT_LIST_SUPER_APPROVAL_PERMISSION;
const SUPER_ADMIN_ONLY_RIGHTS = {
  [OCR_ENGINE_RIGHT]: "Only super admins can grant or revoke the OCR Engine right",
  [DEPOSIT_LIST_SUPER_APPROVAL_RIGHT]: "Only super admins can grant or revoke the Deposit List Super Approval right",
};

class PermissionService {
  async getAllPermissions(opts = {}) {
    if (opts.admin_id) {
      const admin = await permissionModel.getAdminById(opts.admin_id);
      if (!admin) {
        throw new AppError("Admin not found", 404);
      }
      const permissions = await permissionModel.getPermissionsChecklist(opts.admin_id);
      return {
        success: true,
        message: "Permissions checklist fetched successfully",
        data: {
          admin,
          permissions,
        },
      };
    }

    const data = await permissionModel.getAllPermissions();

    return {
      success: true,
      message: "Permissions fetched successfully",
      data,
    };
  }



  async getAdminUsersList() {
    const list = await permissionModel.getAdminUsersList();

    return {
      success: true,
      message: "Admin users list fetched successfully",
      data: list,
    };
  }

  async changeAdminStatus(adminId, status) {
    if (adminId === undefined || adminId === null) {
      throw new AppError("Admin ID is required", 400);
    }
    if (status === undefined || status === null) {
      throw new AppError("Status is required", 400);
    }

    const parsedStatus = parseInt(status, 10);
    if (parsedStatus !== 0 && parsedStatus !== 1) {
      throw new AppError("Status must be 0 or 1", 400);
    }

    const success = await permissionModel.updateAdminStatus(adminId, parsedStatus);
    if (!success) {
      throw new AppError("Admin not found or status not updated", 404);
    }

    return {
      success: true,
      message: "Status changed successfully",
    };
  }

  async addAdmin(adminData) {
    const { name, user_name: rawUserName, email, password, confirm_password, status } = adminData;
    const user_name = typeof rawUserName === "string" ? rawUserName.trim() : rawUserName;

    // Validation
    if (!name) throw new AppError("Name is required", 400);
    if (!user_name) throw new AppError("User name is required", 400);
    if (!email) throw new AppError("Email is required", 400);
    if (!password) throw new AppError("Password is required", 400);
    if (!confirm_password) throw new AppError("Confirm password is required", 400);
    if (status === undefined || status === null) throw new AppError("Status is required", 400);
    if (password.length < 7) throw new AppError("Password must be at least 7 characters", 400);

    let parsedStatus;
    if (typeof status === "boolean") {
      parsedStatus = status ? 1 : 0;
    } else {
      parsedStatus = parseInt(status, 10);
    }

    if (isNaN(parsedStatus) || (parsedStatus !== 0 && parsedStatus !== 1)) {
      throw new AppError("Status must be 0 or 1", 400);
    }

    // Password matching validation
    if (password !== confirm_password) {
      throw new AppError("Password and Confirm Password do not match", 400);
    }

    // Check duplicate username or email
    const duplicate = await permissionModel.checkDuplicateAdmin(user_name, email);
    if (duplicate) {
      if (String(duplicate.user_name).trim() === user_name) {
        throw new AppError("Username already exists", 400);
      }
      if (duplicate.email === email) {
        throw new AppError("Email already exists", 400);
      }
    }

    // Bcrypt hash password
    const BCRYPT_SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // Insert to DB
    const adminId = await permissionModel.createAdmin({
      name,
      user_name,
      email,
      user_password: hashedPassword,
      status: parsedStatus,
    });

    return {
      success: true,
      message: "Admin created successfully",
      data: {
        id: adminId,
        name,
        user_name,
        email,
        status: parsedStatus,
      },
    };
  }

  async editAdmin(adminData) {
    const { admin_id, name, user_name: rawUserName, email, password, confirm_password, status } = adminData;
    const user_name = typeof rawUserName === "string" ? rawUserName.trim() : rawUserName;

    // Validation
    if (!admin_id) throw new AppError("Admin ID is required", 400);
    if (!name) throw new AppError("Name is required", 400);
    if (!user_name) throw new AppError("User name is required", 400);
    if (!email) throw new AppError("Email is required", 400);
    if (status === undefined || status === null) throw new AppError("Status is required", 400);

    let parsedStatus;
    if (typeof status === "boolean") {
      parsedStatus = status ? 1 : 0;
    } else {
      parsedStatus = parseInt(status, 10);
    }

    if (isNaN(parsedStatus) || (parsedStatus !== 0 && parsedStatus !== 1)) {
      throw new AppError("Status must be 0 or 1", 400);
    }

    // Check duplicate username or email for other admins
    const duplicate = await permissionModel.checkDuplicateAdminForEdit(admin_id, user_name, email);
    if (duplicate) {
      if (String(duplicate.user_name).trim() === user_name) {
        throw new AppError("Username already exists", 400);
      }
      if (duplicate.email === email) {
        throw new AppError("Email already exists", 400);
      }
    }

    const updateData = {
      name,
      user_name,
      email,
      status: parsedStatus,
    };

    // If password is provided, validate and hash it
    if (password || confirm_password) {
      if (!password || !confirm_password) {
        throw new AppError("Both password and confirm password are required to change password", 400);
      }
      if (password.length < 7) {
        throw new AppError("Password must be at least 7 characters", 400);
      }
      if (password !== confirm_password) {
        throw new AppError("Password and Confirm Password do not match", 400);
      }
      const BCRYPT_SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
      updateData.user_password = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    }

    const success = await permissionModel.updateAdmin(admin_id, updateData);
    if (!success) {
      throw new AppError("Admin not found or no changes made", 404);
    }

    return {
      success: true,
      message: "Admin updated successfully",
      data: {
        id: Number(admin_id),
        name,
        user_name,
        email,
        status: parsedStatus,
      },
    };
  }

  async updateAdminPermissions(payload, actingAdminId) {
    const { admin_id, permissions, permission_id, permission_name, status, action } = payload;

    if (!admin_id) {
      throw new AppError("Admin ID is required", 400);
    }

    const delegatedApprovalRight = await permissionModel.getPermissionByName(
      DEPOSIT_LIST_SUPER_APPROVAL_RIGHT
    );

    // Only looked up for callers who are not super admins (empty = nothing to guard)
    const guardedRights = SUPER_ADMINS.includes(Number(actingAdminId))
      ? []
      : (
          await Promise.all(
            Object.keys(SUPER_ADMIN_ONLY_RIGHTS).map(async (name) => {
              const right = await permissionModel.getPermissionByName(name);
              return right ? { id: Number(right.id), name, message: SUPER_ADMIN_ONLY_RIGHTS[name] } : null;
            })
          )
        ).filter(Boolean);

    // Scenario 1: Single permission toggle/update
    if (permission_id !== undefined || permission_name !== undefined) {
      let targetPermissionId = permission_id;

      if (permission_name) {
        const perm = await permissionModel.getPermissionByName(permission_name);
        if (!perm) {
          throw new AppError(`Permission '${permission_name}' not found`, 404);
        }
        targetPermissionId = perm.id;
      }

      const guardedTarget = guardedRights.find((right) => right.id === Number(targetPermissionId));
      if (guardedTarget) {
        throw new AppError(guardedTarget.message, 403);
      }

      // Determine if we should assign or revoke
      // status: true/1/ 'assign' -> assign
      // status: false/0/ 'revoke' -> revoke
      let isAssign = true;
      if (status !== undefined) {
        isAssign = status === true || status === 1 || String(status) === "1";
      } else if (action !== undefined) {
        isAssign = action === "assign";
      }

      if (isAssign) {
        if (Number(targetPermissionId) === Number(delegatedApprovalRight?.id)) {
          await permissionModel.setDepositListSuperApprovalPermission({
            adminId: admin_id,
            permissionId: targetPermissionId,
            enabled: true,
            changedBy: actingAdminId,
          });
          return { success: true, message: "Deposit List Super Approval right assigned successfully" };
        }
        await permissionModel.assignPermission(admin_id, targetPermissionId);
        return {
          success: true,
          message: "Permission assigned successfully",
        };
      } else {
        if (Number(targetPermissionId) === Number(delegatedApprovalRight?.id)) {
          await permissionModel.setDepositListSuperApprovalPermission({
            adminId: admin_id,
            permissionId: targetPermissionId,
            enabled: false,
            changedBy: actingAdminId,
          });
          return { success: true, message: "Deposit List Super Approval right revoked successfully" };
        }
        await permissionModel.revokePermission(admin_id, targetPermissionId);
        return {
          success: true,
          message: "Permission revoked successfully",
        };
      }
    }

    // Scenario 2: Bulk replace (if permissions array is provided)
    if (permissions !== undefined) {
      if (!Array.isArray(permissions)) {
        throw new AppError("Permissions must be an array", 400);
      }

      let permissionIds = [];
      const stringNames = permissions.filter((p) => typeof p === "string");
      const numericIds = permissions.filter((p) => typeof p === "number");

      if (stringNames.length > 0) {
        const resolved = await permissionModel.getPermissionsByNames(stringNames);
        permissionIds = permissionIds.concat(resolved.map((r) => r.id));
      }
      permissionIds = permissionIds.concat(numericIds);

      // A bulk save replaces the admin's whole set of rights. For anyone but a super admin it may not
      // change whether a super-admin-only right is in that set (the rights dialog sends it back unchanged).
      if (guardedRights.length) {
        const currentRights = await permissionModel.getPermissionsByAdminId(admin_id);
        const nextIds = permissionIds.map(Number);
        for (const right of guardedRights) {
          if (currentRights.includes(right.name) !== nextIds.includes(right.id)) {
            throw new AppError(right.message, 403);
          }
        }
      }

      await permissionModel.updateAdminPermissions(admin_id, permissionIds, delegatedApprovalRight ? {
        permissionId: Number(delegatedApprovalRight.id),
        changedBy: actingAdminId,
      } : null);

      return {
        success: true,
        message: "Admin permissions updated successfully",
      };
    }

    throw new AppError("Either 'permissions' array or single permission identifier is required", 400);
  }
}

module.exports = new PermissionService();
