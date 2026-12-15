const withdrawalReportService = require('../services/withdrawalReportService');

class WithdrawalReportController {
  async getSummary(req, res, next) {
    try {
      const summary = await withdrawalReportService.getSummary(req.query);
      res.json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  }

  async getList(req, res, next) {
    try {
      const result = await withdrawalReportService.getList(req.query);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new WithdrawalReportController();
