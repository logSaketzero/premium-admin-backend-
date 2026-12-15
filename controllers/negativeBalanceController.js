const negativeBalanceService = require("../services/negativeBalanceService");

class NegativeBalanceController {
  async getList(req, res, next) {
    try {
      const result = await negativeBalanceService.getList(req.query);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new NegativeBalanceController();
