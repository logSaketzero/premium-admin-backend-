const cancelMatchModel = require("../models/cancelMatchModel");
const AppError = require("../errors/AppError");
const { clearUpcomingMatchesCache } = require("../utils/cacheHelper");

const parsePositiveInteger = (value, defaultValue) => {
  const parsedValue = Number.parseInt(value, 10);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    return defaultValue;
  }

  return parsedValue;
};

class CancelMatchService {
  parseJsonField(value, fallbackValue) {
    if (!value) {
      return fallbackValue;
    }

    if (typeof value !== "string") {
      return value;
    }

    try {
      return JSON.parse(value);
    } catch (_error) {
      return value;
    }
  }

  normalizeArrayField(value) {
    if (Array.isArray(value)) {
      return value;
    }

    if (typeof value !== "string") {
      return [];
    }

    try {
      const parsedValue = JSON.parse(value);
      return Array.isArray(parsedValue) ? parsedValue : [];
    } catch (_error) {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  async getCancelMatches(query = {}) {
    const page = parsePositiveInteger(query.page, 1);
    const limit = parsePositiveInteger(query.pageSize || query.limit, 10);
    const offset = (page - 1) * limit;
    const filters = {
      search: query.search || "",
    };

    const [total, data] = await Promise.all([
      cancelMatchModel.countCancelMatches(filters),
      cancelMatchModel.getCancelMatches({ ...filters, limit, offset }),
    ]);

    return {
      success: true,
      status: true,
      message: "Cancel match list fetched successfully",
      total,
      page,
      limit,
      data: data.map((match) => ({
        ...match,
        match_time: this.normalizeArrayField(match.match_time),
        win_ratio: this.normalizeArrayField(match.win_ratio),
      })),
    };
  }

  async getCancelUsers(matchId, query = {}) {
    const page = parsePositiveInteger(query.page, 1);
    const limit = parsePositiveInteger(query.pageSize || query.limit, 10);
    const offset = (page - 1) * limit;

    const [total, data] = await Promise.all([
      cancelMatchModel.countCancelUsers(matchId),
      cancelMatchModel.getCancelUsers({ matchId, limit, offset }),
    ]);

    return {
      success: true,
      status: true,
      message: "Cancel user list fetched successfully",
      total,
      page,
      limit,
      data,
    };
  }

  async markAsPast(req) {
    const id = Number(req.params.id);
    const updated = await cancelMatchModel.markAsPast(id);
    if (!updated) {
      throw new AppError(
        "Match not found or no longer eligible to mark as past",
        404
      );
    }
    await clearUpcomingMatchesCache();
    return {
      success: true,
      message: "Match marked as past successfully",
      data: { id },
    };
  }

  async undoCancel(req) {
    const adminId = req.user?.id;
    if (!adminId) throw new AppError("Admin context missing", 401);

    const id = Number(req.params.id);
    const result = await cancelMatchModel.undoCancel(id, adminId);

    await clearUpcomingMatchesCache();
    return {
      success: true,
      message: "Match undo successful. Bets restored.",
      data: { id, ...result },
    };
  }
}

module.exports = new CancelMatchService();
