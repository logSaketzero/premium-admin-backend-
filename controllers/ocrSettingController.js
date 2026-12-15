const ocrSettingService = require("../services/ocrSettingService");

class OcrSettingController {
  async get(req, res, next) {
    try {
      const result = await ocrSettingService.get();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async update(req, res, next) {
    try {
      const result = await ocrSettingService.set(req.body.engine, req.user.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new OcrSettingController();
