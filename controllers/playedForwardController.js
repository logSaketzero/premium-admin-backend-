const playedForwardService = require("../services/playedForwardService");

class PlayedForwardController {
  async getMatches(req, res, next) {
    try {
      return res.status(200).json(await playedForwardService.listMatches());
    } catch (error) {
      return next(error);
    }
  }

  async getList(req, res, next) {
    try {
      return res.status(200).json(await playedForwardService.getList(req.query));
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new PlayedForwardController();
