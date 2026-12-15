// controllers/testimonialController.js

const testimonialService = require("../services/testimonialService");

class TestimonialController {
  async getAllTestimonials(req, res, next) {
    try {
      const result = await testimonialService.getAllTestimonials();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
  async deleteTestimonial(req, res, next) {
    try {
      const result = await testimonialService.deleteTestimonial(req.params.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new TestimonialController();