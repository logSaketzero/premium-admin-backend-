const CoinReportModel = require("../models/coinReportModel");

class CoinReportService {

  static async getReport(req) {
    const {
      day_type,
      date,
      from_date,
      to_date,
      by_user,
      short_by,
      page,
      limit,
    } = req.query;

    const result = await CoinReportModel.getReport({
      dayType: day_type,
      date,
      fromDate: from_date,
      toDate: to_date,
      byUser: by_user,
      shortBy: short_by,
      page,
      limit,
    });

    return {
      rows: result.rows,
      totals: result.totals,
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    };
  }
}

module.exports = CoinReportService;
