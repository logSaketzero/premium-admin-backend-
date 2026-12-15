const trackUsersService = require("../services/trackUsersService");

class TrackUsersController {
  async getSummary(req, res, next) {
    try {
      const data = await trackUsersService.getSummary();

      return res.status(200).json({
        success: true,
        message: "Track users summary fetched successfully.",
        data,
      });
    } catch (error) {
      console.error("TrackUsers Controller getSummary Error =>", error);
      return next(error);
    }
  }

  async refresh(req, res, next) {
    try {
      const data = await trackUsersService.refreshNow();

      return res.status(200).json({
        success: true,
        message: data.refreshed
          ? "User activity categories refreshed."
          : "A refresh is already running. The counts will update when it finishes.",
        data,
      });
    } catch (error) {
      console.error("TrackUsers Controller refresh Error =>", error);
      return next(error);
    }
  }
}

module.exports = new TrackUsersController();
