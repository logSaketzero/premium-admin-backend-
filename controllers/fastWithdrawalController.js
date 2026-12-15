const fastWithdrawalService = require("../services/fastWithdrawalService");

class FastWithdrawalController {
  async get(req, res, next) {
    try {
      const result = await fastWithdrawalService.get();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async update(req, res, next) {
    try {
      const { amount, charge, duration, status } = req.body;
      const result = await fastWithdrawalService.update({ amount, charge, duration, status });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new FastWithdrawalController();
