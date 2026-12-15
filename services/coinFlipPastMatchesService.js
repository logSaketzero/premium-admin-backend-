const CoinFlipPastMatchesModel = require("../models/coinFlipPastMatchesModel");
const AppError = require("../errors/AppError");

const ensurePositiveId = (raw, label = "id") => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
};

class CoinFlipPastMatchesService {

  static async getListing(req) {
    const {
      day_type,
      date,
      from_time,
      to_time,
      from_date,
      to_date,
      page,
      limit,
    } = req.query;

    // Parse to integers — Joi already converts but guard at service boundary too.
    const pg  = Math.max(1, Number.parseInt(page,  10) || 1);
    const lmt = Math.max(1, Number.parseInt(limit, 10) || 10);

    const result = await CoinFlipPastMatchesModel.getPastMatches({
      dayType: day_type,
      date,
      fromTime: from_time,
      toTime: to_time,
      fromDate: from_date,
      toDate: to_date,
      page: pg,
      limit: lmt,
    });

    return {
      rows: result.rows,
      total: result.total,
      page: pg,
      limit: lmt,
      totalPages: Math.ceil(result.total / lmt),
    };
  }

  static async getWinners(matchId) {
    const id = ensurePositiveId(matchId, "match id");
    return CoinFlipPastMatchesModel.getWinners(id);
  }
}

module.exports = CoinFlipPastMatchesService;
