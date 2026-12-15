const commonService = require("../services/commonService");

class CommonController {
  async getUsersDropdown(req, res) {
    try {
      const response =
        await commonService.getUsersDropdown(req);

      return res.status(200).json({
        success: true,
        data: response.data,
        pagination: response.pagination,
      });
    } catch (error) {
      console.log("Common Users Dropdown Controller Error =>", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  }

  async getAdminsDropdown(req, res) {
    try {
      const response = await commonService.getAdminsDropdown();
      return res.status(200).json({ success: true, data: response.data });
    } catch (error) {
      console.log('Common Admins Dropdown Controller Error =>', error);
      return res.status(500).json({ success: false, message: error.message || 'Something went wrong.' });
    }
  }

  async getMatchesDropdown(req, res) {
    try {
      const response = await commonService.getMatchesDropdown(req);
      return res.status(200).json({
        success: true,
        data: response.data,
      });
    } catch (error) {
      console.log("Common Matches Dropdown Controller Error =>", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  }

  async getActiveAdmins(req, res, next) {
    try {
      const result = await commonService.getActiveAdmins();
      return res.status(200).json(result);
    } catch (error) {
      console.log("Common Get Active Admins Controller Error =>", error);
      return next(error);
    }
  }

  async getDistinctBankNames(req, res, next) {
    try {
      const result = await commonService.getDistinctBankNames();
      return res.status(200).json(result);
    } catch (error) {
      console.log("Common Get Distinct Bank Names Controller Error =>", error);
      return next(error);
    }
  }
}

module.exports = new CommonController();
