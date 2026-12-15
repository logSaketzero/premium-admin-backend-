// services/pageService.js

const pageModel = require("../models/pageModel");

class PageService {
  async getAllPages() {
    const data = await pageModel.getAllPages();

    return {
      success: true,
      message: "Page list fetched successfully",
      data
    };
  }
  async deletePage(id) {
    const result = await pageModel.deletePage(id);

    if (result.affectedRows === 0) {
      return {
        success: false,
        message: "Page already deleted or not found"
      };
    }

    return {
      success: true,
      message: "Page deleted successfully"
    };
  }
  
}

module.exports = new PageService();