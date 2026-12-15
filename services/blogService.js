// services/blogService.js

const blogModel = require("../models/blogModel");

class BlogService {

  async getAllBlogs() {
    const data = await blogModel.getAllBlogs();

    return {
      success: true,
      message: "Blog list fetched successfully",
      data
    };
  }

  async deleteBlog(id) {
    const result = await blogModel.deleteBlog(id);

    if (result.affectedRows === 0) {
      return {
        success: false,
        message: "Blog already deleted or not found"
      };
    }

    return {
      success: true,
      message: "Blog deleted successfully"
    };
  }
}

module.exports = new BlogService();