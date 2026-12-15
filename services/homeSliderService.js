const fs = require("fs");
const path = require("path");
const homeSliderModel = require("../models/homeSliderModel");

const sliderUploadDir = path.join(process.cwd(), "assets", "uploads", "slider");

const deleteSliderImage = (filename) => {
  if (!filename) {
    return;
  }

  const imagePath = path.join(sliderUploadDir, path.basename(filename));

  if (fs.existsSync(imagePath)) {
    fs.unlinkSync(imagePath);
  }
};

class HomeSliderService {
  async addSlider(body, file, user) {
    const { slider_name, heading } = body;

    if (!slider_name || !heading) {
      deleteSliderImage(file ? file.filename : null);

      return {
        success: false,
        message: "Slider name and heading are required",
        data: {},
        statusCode: 400
      };
    }

    if (!file) {
      return {
        success: false,
        message: "Slider image is required",
        data: {},
        statusCode: 400
      };
    }

    const result = await homeSliderModel.addSlider({
      title: slider_name,
      slider_heading: heading,
      images: file.filename,
      userBy: user.id
    });

    return {
      success: true,
      message: "Slider added successfully",
      data: {
        id: result.insertId,
        title: slider_name,
        slider_heading: heading,
        images: file.filename
      },
      statusCode: 201
    };
  }

  async updateSlider(id, body, file, user) {
    const { slider_name, heading } = body;

    if (!slider_name || !heading) {
      deleteSliderImage(file ? file.filename : null);

      return {
        success: false,
        message: "Slider name and heading are required",
        data: {},
        statusCode: 400
      };
    }

    const existingSlider = await homeSliderModel.getSliderById(id);

    if (!existingSlider) {
      deleteSliderImage(file ? file.filename : null);

      return {
        success: false,
        message: "Slider not found",
        data: {},
        statusCode: 404
      };
    }

    const image = file ? file.filename : existingSlider.images;

    const result = await homeSliderModel.updateSlider(id, {
      title: slider_name,
      slider_heading: heading,
      images: image,
      userBy: user.id
    });

    if (result.affectedRows === 0) {
      deleteSliderImage(file ? file.filename : null);

      return {
        success: false,
        message: "Slider not found",
        data: {},
        statusCode: 404
      };
    }

    if (file) {
      deleteSliderImage(existingSlider.images);
    }

    return {
      success: true,
      message: "Slider updated successfully",
      data: {
        id: Number(id),
        title: slider_name,
        slider_heading: heading,
        images: image
      }
    };
  }
}

module.exports = new HomeSliderService();
