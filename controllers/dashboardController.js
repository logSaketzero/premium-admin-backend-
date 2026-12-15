const dashboardService = require("../services/dashboardService");

class DashboardController {
  async getDashboard(_req, res, next) {
    try {
      const dashboardData = await dashboardService.getDashboardData();

      return res.status(200).json({
        success: true,
        data: dashboardData
      });
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new DashboardController();
