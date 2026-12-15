const pool = require("../config/database");
const pastMatchModel = require("../models/pastMatchModel");
const { clearUpcomingMatchesCache } = require("../utils/cacheHelper");

const parsePositiveInteger = (value, defaultValue) => {
  const parsedValue = Number.parseInt(value, 10);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    return defaultValue;
  }

  return parsedValue;
};

class pastMatchService {
  static parseJsonField(value, fallbackValue) {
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

  static normalizeArrayField(value) {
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

  static async getTeamNameMap(teamRefs = []) {
    const cleanedRefs = [...new Set(
      teamRefs
        .filter((ref) => ref !== null && ref !== undefined && String(ref).trim() !== "")
        .map((ref) => String(ref).trim())
    )];

    if (!cleanedRefs.length) {
      return new Map();
    }

    const numericRefs = cleanedRefs.filter((ref) => /^\d+$/.test(ref));
    const textRefs = cleanedRefs.filter((ref) => !/^\d+$/.test(ref));

    const conditions = [];
    const params = [];

    if (numericRefs.length) {
      conditions.push(`id IN (${numericRefs.map(() => "?").join(",")})`);
      params.push(...numericRefs.map((ref) => Number(ref)));
    }

    if (textRefs.length) {
      conditions.push(`team_name IN (${textRefs.map(() => "?").join(",")})`);
      params.push(...textRefs);
    }

    if (!conditions.length) {
      return new Map();
    }

    const query = `
      SELECT id, team_name
      FROM tbl_team
      WHERE ${conditions.join(" OR ")}
    `;

    const [rows] = await pool.execute(query, params);
    const teamNameMap = new Map();

    rows.forEach((row) => {
      teamNameMap.set(String(row.id), row.team_name);
      teamNameMap.set(String(row.team_name), row.team_name);
    });

    return teamNameMap;
  }

  static async getAllPastMatches(query = {}) {
    const page = parsePositiveInteger(query.page, 1);
    const limit = parsePositiveInteger(query.pageSize || query.limit, 10);
    const offset = (page - 1) * limit;
    const filters = {
      search: query.search || "",
      today: query.today || "",
      date: query.date || query.singleDate || "",
      startDate: query.startDate || query.from_date || query.fromDate || "",
      endDate: query.endDate || query.to_date || query.toDate || ""
    };

    const [total, data] = await Promise.all([
      pastMatchModel.countPastMatches(filters),
      pastMatchModel.getAllPastMatches({ ...filters, limit, offset })
    ]);

    const teamNameMap = await this.getTeamNameMap([
      ...data.map((match) => match.team_one_ref),
      ...data.map((match) => match.team_two_ref),
    ]);

    return {
      success: true,
      status: true,
      message: "Past match list fetched successfully",
      total,
      page,
      limit,
      data: data.map((match) => ({
        match_id: match.match_id,
        match_name: match.match_name,
        team_one_name: teamNameMap.get(String(match.team_one_ref)) ?? null,
        team_two_name: teamNameMap.get(String(match.team_two_ref)) ?? null,
        date: match.date,
        time: this.normalizeArrayField(match.time),
        added_by: match.added_by,
      }))
    };
  }

  static async resetPastMatches(id) {
    const result = await pastMatchModel.resetPastMatches(id);
    if (result) {
      await clearUpcomingMatchesCache();
      return {
        success: true,
        status: true,
        message: "Past matches reset successfully"
      };
    } else {
      return {
        success: false,
        status: false,
        message: "Failed to reset past matches"
      };
    }
  }

  static async archivePastMatch(id) {
    const result = await pastMatchModel.archivePastMatch(id);

    if (result) {
      return {
        success: true,
        status: true,
        message: "Past match archived successfully"
      };
    }

    return {
      success: false,
      status: false,
      message: "Past match not found or already archived"
    };
  }
}

module.exports = pastMatchService;
