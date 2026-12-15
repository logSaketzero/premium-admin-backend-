const sliderModel = require("../models/sliderModel");

class SliderService {
  async getAllSliders() {
    const data = await sliderModel.getAllSliders();

    return {
      success: true,
      message: "Slider list fetched successfully",
      data
    };
  }

  async deleteSlider(id) {
    const result = await sliderModel.deleteSlider(id);

    if (result.affectedRows === 0) {
      return {
        success: false,
        message: "Slider already deleted or not found"
      };
    }

    return {
      success: true,
      message: "Slider deleted successfully"
    };
  }
}

module.exports = new SliderService();