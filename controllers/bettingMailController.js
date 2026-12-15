const bettingMailService = require("../services/bettingMailService");

class BettingMailController {
  async getCurrentThreshold(req, res, next) {
    try {
      const result = await bettingMailService.getCurrentThreshold();
      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async createBettingMail(req, res, next) {
    try {
      const result = await bettingMailService.createBettingMail(
        req.body,
        req.user
      );

      return res.status(result.statusCode || 200).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new BettingMailController();
