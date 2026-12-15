const betService = require("../services/betService");

class BetController {
  async getMatchBets(req, res, next) {
    try {
      const result = await betService.getMatchBets(req.params.matchId, req.query);
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async getTotalBetAmount(req, res, next) {
    try {
      const result = await betService.getTotalBetAmount(req.params.matchId);
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async cancelBet(req, res, next) {
  try {
    const { betId } = req.body;

    const result = await betService.cancelBet(
      betId,
      req.user.id
    );

    const statusCode = result.status ? 200 : 400;

    return res.status(statusCode).json(result);
  } catch (error) {
    return next(error);
  }
}

  async getBetList(req, res, next) {
    try {
      const result = await betService.getBetList(req.query);
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      return next(error);
    }
  }

  async searchMatches(req, res, next) {
    try {
      const result = await betService.searchMatches(req.query.query);
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new BetController();
