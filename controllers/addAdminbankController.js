const addAdminbankService = require("../services/addAdminbankService");

class AddAdminbankController {

  // Add bank accounts for selected admin
  async addAdminBanks(req, res, next) {
    try {
      const result = await addAdminbankService.addAdminBanks(req.body);
      return res.status(201).json(result);
    } catch (error) {
      return next(error);
    }
  }

  // Get bank accounts listing
  async getBankAccountsListing(req, res, next) {
    try {
      const result = await addAdminbankService.getBankAccountsListing(req.query);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  // Get active bank accounts of the logged-in admin
  async getMyBanks(req, res, next) {
    try {
      const result = await addAdminbankService.getMyBanks(req.user.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  // Get active bank accounts of a specific admin by path parameter ID
  async getAdminDetails(req, res, next) {
    try {
      const { adminId } = req.params;
      const parsedAdminId = parseInt(adminId, 10);
      if (isNaN(parsedAdminId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admin ID"
        });
      }

      const result = await addAdminbankService.getMyBanks(parsedAdminId);
      result.message = "Admin details fetched successfully";
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  // Update bank accounts details and daily balance entry
  async updateBank(req, res, next) {
    try {
      const { SUPER_ADMINS } = require("../config/superAdmins");
      const loggedAdminId = req.user.id;
      const isSuperAdmin = SUPER_ADMINS.includes(Number(loggedAdminId));

      const result = await addAdminbankService.updateBank(
        loggedAdminId,
        isSuperAdmin,
        req.body,
        req.files
      );

      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new AddAdminbankController();
