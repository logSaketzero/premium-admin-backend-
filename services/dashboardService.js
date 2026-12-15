const dashboardModel = require("../models/dashboardModel");

class DashboardService {
  async getDashboardData() {
    return dashboardModel.getDashboardData();
  }
}

module.exports = new DashboardService();
