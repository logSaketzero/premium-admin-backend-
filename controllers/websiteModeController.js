const websiteModeService = require("../services/websiteModeService");

class WebsiteModeController {
  async getStatus(req, res, next) {
    try {
      const result = await websiteModeService.getStatus();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const { title, date, time, status } = req.body;
      const result = await websiteModeService.updateStatus({ title, date, time, status });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new WebsiteModeController();
