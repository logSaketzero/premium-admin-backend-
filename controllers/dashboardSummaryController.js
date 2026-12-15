const dashboardSummaryService = require("../services/dashboardSummaryService");

class DashboardSummaryController {
  async getSummary(req, res, next) {
    try {
      const result = await dashboardSummaryService.getSummary(req);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new DashboardSummaryController();
