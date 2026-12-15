const CoinFlipPastMatchesService = require("../services/coinFlipPastMatchesService");

class CoinFlipPastMatchesController {

  static async getListing(req, res, next) {
    try {
      const result = await CoinFlipPastMatchesService.getListing(req);
      return res.status(200).json({
        success: true,
        message: "Past coin matches fetched successfully.",
        count: result.rows.length,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
        data: result.rows,
      });
    } catch (error) {
      return next(error);
    }
  }

  static async getWinners(req, res, next) {
    try {
      const winners =
        await CoinFlipPastMatchesService.getWinners(req.params.id);
      return res.status(200).json({
        success: true,
        message: "Winners fetched successfully.",
        count: winners.length,
        data: winners,
      });
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = CoinFlipPastMatchesController;
