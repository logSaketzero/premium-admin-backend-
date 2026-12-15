const homeSliderService = require("../services/homeSliderService");

class HomeSliderController {
  async addSlider(req, res, next) {
    try {
      const result = await homeSliderService.addSlider(
        req.body,
        req.file,
        req.user
      );

      return res.status(result.statusCode || 201).json(result);
    } catch (error) {
      next(error);
    }
  }

  async updateSlider(req, res, next) {
    try {
      const result = await homeSliderService.updateSlider(
        req.params.id,
        req.body,
        req.file,
        req.user
      );

      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new HomeSliderController();