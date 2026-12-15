const winnerModel = require("../models/winnerModel");
const AppError = require("../errors/AppError");

const parsePositiveInteger = (value, defaultValue) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1) return defaultValue;
  return parsed;
};

class WinnerService {
  parseJsonField(value, fallback) {
    if (!value) return fallback;
    if (typeof value !== "string") return value;
    try {
      return JSON.parse(value);
    } catch (_) {
      return value;
    }
  }

  normalizeArrayField(value) {
    if (Array.isArray(value)) return value;
    if (typeof value !== "string") return [];
    try {
      const parsedValue = JSON.parse(value);
      return Array.isArray(parsedValue) ? parsedValue : [];
    } catch (_) {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  async getWinners(query = {}) {
    const page = parsePositiveInteger(query.page, 1);
    const limit = parsePositiveInteger(query.pageSize || query.limit, 10);
    const offset = (page - 1) * limit;

    const filters = {
      search: query.search || "",
      match_id: query.match_id ? Number(query.match_id) : undefined,
      day_type: query.day_type || "",
      ddate: query.ddate || "",
      from_date: query.from_date || "",
      to_date: query.to_date || "",
    };

    const [total, data] = await Promise.all([
      winnerModel.countWinners(filters),
      winnerModel.getWinners({ ...filters, limit, offset }),
    ]);

    return {
      success: true,
      status: true,
      message: "Winner list fetched successfully",
      total,
      page,
      limit,
      data: data.map((row) => ({
        ...row,
        match_time: this.normalizeArrayField(row.match_time),
        win_ratio: this.normalizeArrayField(row.win_ratio),
      })),
    };
  }

  async getWinnerUsers(winId, query = {}) {
    const page = parsePositiveInteger(query.page, 1);
    const limit = parsePositiveInteger(query.pageSize || query.limit, 10);
    const offset = (page - 1) * limit;

    const [total, data] = await Promise.all([
      winnerModel.countWinnerUsers(winId),
      winnerModel.getWinnerUsers({ winId, limit, offset }),
    ]);

    return {
      success: true,
      status: true,
      message: "Winner users fetched successfully",
      total,
      page,
      limit,
      data,
    };
  }

  async getBetStatus() {
    const row = await winnerModel.getBetStatus();
    return {
      success: true,
      message: "Bet status fetched successfully",
      data: row,
    };
  }

  async updateBetStatus(value) {
    const row = await winnerModel.updateBetStatus(value);
    return {
      success: true,
      message: `Betting turned ${value === "1" ? "ON" : "OFF"} successfully`,
      data: row,
    };
  }

  async getMatchesForWinner() {
    const rows = await winnerModel.getMatchesForWinner();
    return {
      success: true,
      message: "Matches for winner selection fetched successfully",
      data: rows,
    };
  }

  async getMatchTeams(matchId) {
    const match = await winnerModel.getMatchTeams(matchId);
    if (!match) {
      throw new AppError("Match not found", 404);
    }

    let teams;
    if (match._betTeamsFallback) {
      teams = match._fallbackTeams || [];
    } else {
      teams = [];
      if (match.team_one_id) {
        teams.push({ id: match.team_one_id, team_name: match.team_one_name });
      }
      if (match.team_two_id) {
        teams.push({ id: match.team_two_id, team_name: match.team_two_name });
      }
    }

    return {
      success: true,
      message: "Match teams fetched successfully",
      data: {
        match_id:   match.id,
        match_name: match.match_name,
        match_time: this.normalizeArrayField(match.match_time),
        win_ratio:  this.normalizeArrayField(match.win_ratio),
        teams,
      },
    };
  }

  async addWinner(body, adminId) {
    const matchId = Number(body.match_id);
    const teamId  = Number(body.team_id);
    const result  = await winnerModel.saveWinner({ matchId, teamId }, adminId);

    return {
      success: true,
      message: "Winner declared successfully",
      data: result,
    };
  }

  async archiveWinner(winId) {
    const archived = await winnerModel.archiveWinner(winId);
    if (!archived) {
      throw new AppError("Winner not found or already archived", 404);
    }
    return {
      success: true,
      message: "Winner archived successfully",
    };
  }

  async resetWinner(winId, adminId) {
    const result = await winnerModel.resetWinner(winId, adminId);
    return {
      success: true,
      message: "Winner reset successfully",
      data: result,
    };
  }

  async updateWinner(winId, body, adminId) {
    const newTeamId = Number(body.team_id);
    const result = await winnerModel.updateWinnerTeam(winId, newTeamId, adminId);
    return {
      success: true,
      message: "Winner updated successfully",
      data: result,
    };
  }
}

module.exports = new WinnerService();
