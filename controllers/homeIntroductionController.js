// controllers/homeIntroductionController.js

const homeIntroductionService = require("../services/homeIntroductionService");

class HomeIntroductionController {
  async getAllIntroduction(req, res, next) {
    try {
      const result = await homeIntroductionService.getAllIntroduction();
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
  async deleteIntroduction(req, res, next) {
    try {
      const result = await homeIntroductionService.deleteIntroduction(req.params.id);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async editIntroduction(req, res, next) {
    try {
      const result = await homeIntroductionService.editIntroduction(req.params.id, req.body, req.file, req.user);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new HomeIntroductionController();