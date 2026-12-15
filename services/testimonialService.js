// services/testimonialService.js

const testimonialModel = require("../models/testimonialModel");

class TestimonialService {
  async getAllTestimonials() {
    const data = await testimonialModel.getAllTestimonials();

    return {
      success: true,
      message: "Testimonial list fetched successfully",
      data
    };
  }
  async deleteTestimonial(id) {
    const result = await testimonialModel.deleteTestimonial(id);

    if (result.affectedRows === 0) {
      return {
        success: false,
        message: "Testimonial already deleted or not found"
      };
    }

    return {
      success: true,
      message: "Testimonial deleted successfully"
    };
  }
}

module.exports = new TestimonialService();