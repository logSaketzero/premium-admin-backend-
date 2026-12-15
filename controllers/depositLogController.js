const depositLogService = require('../services/depositLogService');

class DepositLogController {
  async getLogs(req, res, next) {
    try {
      const result = await depositLogService.getLogs(req.query);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new DepositLogController();
