const usersStatticsService = require("../services/usersStatticsService");

class UsersStatticsController {
  async userStatisticsFilter(req, res, next) {
    try {
      const response = await usersStatticsService.userStatisticsFilter(req);

      return res.status(200).json({
        success: true,
        message: "User statistics fetched successfully.",
        data: response
      });
    } catch (error) {
      console.error("User Statistics Controller Error =>", error);
      return next(error);
    }
  }
}

module.exports = new UsersStatticsController();
