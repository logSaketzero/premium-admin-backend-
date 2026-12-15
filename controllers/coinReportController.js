const CoinReportService = require("../services/coinReportService");

class CoinReportController {

  static async getListing(req, res, next) {
    try {
      const result = await CoinReportService.getReport(req);
      return res.status(200).json({
        success: true,
        message: "Coin report fetched successfully.",
        count: result.rows.length,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
        totals: result.totals,
        data: result.rows,
      });
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = CoinReportController;
