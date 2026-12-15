const permissionService = require("../services/permissionService");

class PermissionController {
  async getAllPermissions(req, res, next) {
    try {
      const { page, limit, admin_id } = req.query;
      const result = await permissionService.getAllPermissions({ page, limit, admin_id });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }



  async getAdminUsersList(req, res, next) {
    try {
      const result = await permissionService.getAdminUsersList();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async changeAdminStatus(req, res, next) {
    try {
      const { admin_id, status } = req.body;
      const result = await permissionService.changeAdminStatus(admin_id, status);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async addAdmin(req, res, next) {
    try {
      const result = await permissionService.addAdmin(req.body);
      return res.status(201).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async editAdmin(req, res, next) {
    try {
      const result = await permissionService.editAdmin(req.body);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async updateAdminPermissions(req, res, next) {
    try {
      const result = await permissionService.updateAdminPermissions(req.body, req.user.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new PermissionController();