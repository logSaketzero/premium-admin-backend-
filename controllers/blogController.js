// controllers/blogController.js

const blogService = require("../services/blogService");

class BlogController {

  async getAllBlogs(req, res, next) {
    try {
      const result = await blogService.getAllBlogs();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async deleteBlog(req, res, next) {
    try {
      const result = await blogService.deleteBlog(req.params.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new BlogController();