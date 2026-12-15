const sliderService = require("../services/sliderService");

class SliderController {
  async getAllSliders(req, res, next) {
    try {
      const result = await sliderService.getAllSliders();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
    async deleteSlider(req, res, next) {
    try {
      const result = await sliderService.deleteSlider(req.params.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
  
}

module.exports = new SliderController();