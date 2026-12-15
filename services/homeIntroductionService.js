// services/homeIntroductionService.js

const homeIntroductionModel = require("../models/homeIntroductionModel");

class HomeIntroductionService {
  async getAllIntroduction() {
    const data = await homeIntroductionModel.getAllIntroduction();

    return {
      success: true,
      message: "Introduction list fetched successfully",
      data
    };
  }

  async deleteIntroduction(id) {
    const result = await homeIntroductionModel.deleteIntroduction(id);

    if (result.affectedRows === 0) {
      return {
        success: false,
        message: "Introduction already deleted or not found"
      };
    }

    return {
      success: true,
      message: "Introduction deleted successfully"
    };
  }

  // EDIT INTRODUCTION SERVICE
  async editIntroduction(id, body, file, user) {
    // Extract all required fields from request body
    const {
      title,
      description
    } = body;

    // Basic validation:
    // Title and description are mandatory
    if (!title || !description) {
      return {
        success: false,
        message: "Title and description are required"
      };
    }

    // Fetch existing introduction from database using introduction ID
    // This helps us:
    // 1. Check if introduction exists
    // 2. Keep old image if no new image uploaded
    const existingIntroduction = await homeIntroductionModel.getIntroductionById(id);

    // If introduction does not exist, return error
    if (!existingIntroduction) {
      return {
        success: false,
        message: "Introduction not found"
      };
    }

    // Image handling:
    // If new image uploaded -> use new image
    // Else -> keep old existing image
    const image = file ? file.filename : existingIntroduction.images;

    // Update introduction in database
    const result = await homeIntroductionModel.updateIntroduction(id, {
      title,              // Updated title
      description,        // Updated description
      images: image       // New or old image
    });

    // Return success response
    return {
      success: true,
      message: "Introduction updated successfully"
    };
  }
}

module.exports = new HomeIntroductionService();