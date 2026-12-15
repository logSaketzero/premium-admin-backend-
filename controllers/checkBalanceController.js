const checkBalanceService = require("../services/checkBalanceService");

class CheckBalanceController {
  // Fetch balance check list
  async getBalances(req, res, next) {
    try {
      const result = await checkBalanceService.getBalances(req.query);
      return res.status(200).json(result);
    } catch (error) {
      console.error("CheckBalanceController.getBalances Error =>", error);
      return next(error);
    }
  }

  // Approve a balance difference
  async approveDifference(req, res, next) {
    try {
      const { difference_id } = req.body;
      if (difference_id === undefined || difference_id === null) {
        return res.status(400).json({
          success: false,
          message: "difference_id is required"
        });
      }

      const result = await checkBalanceService.approveDifference(difference_id, req.user.id);
      return res.status(200).json(result);
    } catch (error) {
      console.error("CheckBalanceController.approveDifference Error =>", error);
      return next(error);
    }
  }

  // Get total approved balance sum
  async getTotalBalance(req, res, next) {
    try {
      const result = await checkBalanceService.getTotalBalance(req.query);
      return res.status(200).json(result);
    } catch (error) {
      console.error("CheckBalanceController.getTotalBalance Error =>", error);
      return next(error);
    }
  }
}

module.exports = new CheckBalanceController();
