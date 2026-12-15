const CoinFlipCurrentMatchesModel = require("../models/coinFlipCurrentMatchesModel");
const AppError = require("../errors/AppError");

const ensurePositiveId = (raw, label = "id") => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
};

class CoinFlipCurrentMatchesService {

  static async getListing() {
    return CoinFlipCurrentMatchesModel.getCurrentMatch();
  }

  static async getMatchStats(matchId) {
    const id = ensurePositiveId(matchId, "match id");
    return CoinFlipCurrentMatchesModel.getMatchStats(id);
  }

  static async getPastResults(matchId) {
    const id = ensurePositiveId(matchId, "match id");
    return CoinFlipCurrentMatchesModel.getPastResults(id);
  }

  static async getMatchById(matchId) {
    const id = ensurePositiveId(matchId, "match id");
    const row = await CoinFlipCurrentMatchesModel.getMatchById(id);
    if (!row) {
      throw new AppError("Match not found", 404);
    }
    return row;
  }

  static async updateMatch(req) {
    const adminId = req.user?.id;
    if (!adminId) throw new AppError("Admin context missing", 401);

    const id = Number(req.params.id);
    const result = await CoinFlipCurrentMatchesModel.updateMatch(id, {
      ...req.body,
      adminId,
    });

    if (result.affectedRows === 0) {
      const existing = await CoinFlipCurrentMatchesModel.getMatchById(id);
      if (!existing) throw new AppError("Match not found", 404);
      throw new AppError("Match is expired and cannot be edited", 409);
    }

    return { id, ...req.body };
  }

  static async deleteMatch(req) {
    const id = Number(req.params.id);
    const result = await CoinFlipCurrentMatchesModel.deleteMatch(id);
    if (result.affectedRows === 0) {
      throw new AppError("Match not found", 404);
    }
    return { id };
  }
}

module.exports = CoinFlipCurrentMatchesService;
