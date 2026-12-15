const CoinFlipCurrentMatchesService = require("../services/coinFlipCurrentMatchesService");

class CoinFlipCurrentMatchesController {

  static async getListing(_req, res, next) {
    try {
      const matches = await CoinFlipCurrentMatchesService.getListing();
      return res.status(200).json({
        success: true,
        message: "Current coin matches fetched successfully.",
        count: matches.length,
        data: matches,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getStats(req, res, next) {
    try {
      const data = await CoinFlipCurrentMatchesService.getMatchStats(req.params.id);
      return res.status(200).json({
        success: true,
        message: "Match stats fetched successfully.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getPastResults(req, res, next) {
    try {
      const data = await CoinFlipCurrentMatchesService.getPastResults(req.params.id);
      return res.status(200).json({
        success: true,
        message: "Past results fetched successfully.",
        count: data.length,
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getById(req, res, next) {
    try {
      const data = await CoinFlipCurrentMatchesService.getMatchById(req.params.id);
      return res.status(200).json({
        success: true,
        message: "Match fetched successfully.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async update(req, res, next) {
    try {
      const data = await CoinFlipCurrentMatchesService.updateMatch(req);
      return res.status(200).json({
        success: true,
        message: "Match updated successfully.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async remove(req, res, next) {
    try {
      const data = await CoinFlipCurrentMatchesService.deleteMatch(req);
      return res.status(200).json({
        success: true,
        message: "Match deleted successfully.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = CoinFlipCurrentMatchesController;
