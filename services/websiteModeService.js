const websiteModeModel = require("../models/websiteModeModel");

class WebsiteModeService {
  async getStatus() {
    const data = await websiteModeModel.get();
    return {
      success: true,
      message: "Website mode fetched successfully",
      data,
    };
  }

  async updateStatus({ title, date, time, status }) {

    const formattedDate = date ? new Date(date).toISOString().split("T")[0] : null;

    await websiteModeModel.update({ title, date: formattedDate, time, status });
    const data = await websiteModeModel.get();
    return {
      success: true,
      message: "Website mode updated successfully",
      data,
    };
  }
}

module.exports = new WebsiteModeService();
