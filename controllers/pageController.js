// controllers/pageController.js

const pageService = require("../services/pageService");

class PageController {
  async getAllPages(req, res, next) {
    try {
      const result = await pageService.getAllPages();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
  async deletePage(req, res, next) {
    try {
      const result = await pageService.deletePage(req.params.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
  
}

module.exports = new PageController();