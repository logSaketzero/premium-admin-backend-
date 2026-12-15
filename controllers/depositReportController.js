const depositReportService = require('../services/depositReportService');

class DepositReportController {
  async getSummary(req, res, next) {
    try {
      const summary = await depositReportService.getSummary(req.query);
      res.json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  }

  async getList(req, res, next) {
    try {
      const result = await depositReportService.getList(req.query);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new DepositReportController();