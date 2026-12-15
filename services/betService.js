const betModel = require("../models/betModel");

// Parse positive integer values safely
const parsePositiveInteger = (value, defaultValue) => {
  const parsedValue = Number.parseInt(value, 10);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    return defaultValue;
  }

  return parsedValue;
};

// Reusable function to parse JSON array strings
const parseJsonArray = (value, convertToNumber = false) => {
  try {
    const parsedValue = JSON.parse(value || "[]");

    return convertToNumber
      ? parsedValue.map(Number)
      : parsedValue;

  } catch (error) {
    return [];
  }
};

class BetService {

  // Fetch all bets of a particular match
  async getMatchBets(matchId, query) {

    // Validate and parse match id
    const parsedMatchId = parsePositiveInteger(
      matchId,
      null
    );

    // Pagination values
    const page = parsePositiveInteger(
      query.page,
      1
    );

    const limit = parsePositiveInteger(
      query.limit,
      10
    );

    const offset = (page - 1) * limit;

    // Invalid match id check
    if (!parsedMatchId) {
      return {
        status: false,
        message: "Invalid match ID"
      };
    }

    // Fetch match details
    const match = await betModel.getMatchById(
      parsedMatchId
    );

    // Match existence check
    if (!match) {
      return {
        status: false,
        message: "Match not found"
      };
    }

    // Fetch total bets count and paginated bet data together
    const [total, data] = await Promise.all([
      betModel.countMatchBets(parsedMatchId),

      betModel.getMatchBets(
        parsedMatchId,
        limit,
        offset
      )
    ]);

    // Parse match object JSON fields
    match.match_time = parseJsonArray(
      match.match_time
    );

    match.win_ratio = parseJsonArray(
      match.win_ratio,
      true
    );

    // Parse JSON fields inside each bet row
    data.forEach((bet) => {

      bet.match_time = parseJsonArray(
        bet.match_time
      );

      bet.win_ratio = parseJsonArray(
        bet.win_ratio,
        true
      );

    });

    return {
      status: true,
      message: "Match bets fetched successfully",

      // Total records count
      total,

      // Pagination info
      page,
      limit,

      // Match details object
      match,

      // Bet listing data
      data
    };
  }

  async getTotalBetAmount(matchId) {
    const parsedMatchId = parsePositiveInteger(matchId, null);

    if (!parsedMatchId) {
      return {
        status: false,
        message: "Invalid match ID"
      };
    }

    const match = await betModel.getMatchById(parsedMatchId);

    if (!match) {
      return {
        status: false,
        message: "Match not found"
      };
    }

    const [teamOne, teamTwo, teamOneTotalBet, teamTwoTotalBet] =
      await Promise.all([
        betModel.getTeamById(match.team_one_name),
        betModel.getTeamById(match.team_two_name),
        betModel.getTeamTotalBet(parsedMatchId, match.team_one_name),
        betModel.getTeamTotalBet(parsedMatchId, match.team_two_name)
      ]);

    const teamOneTotal = Number(teamOneTotalBet || 0);
    const teamTwoTotal = Number(teamTwoTotalBet || 0);

    match.match_time = parseJsonArray(match.match_time);
    match.win_ratio = parseJsonArray(match.win_ratio, true);

    return {
      status: true,
      message: "Total bet amount fetched successfully",
      data: {
        match,
        team_one_name: teamOne?.team_name || null,
        team_two_name: teamTwo?.team_name || null,
        team_one_total_bet: teamOneTotal,
        team_two_total_bet: teamTwoTotal,
        total_difference: Math.abs(teamOneTotal - teamTwoTotal)
      }
    };
  }

  async cancelBet(betId, adminId) {

    const parsedBetId = parsePositiveInteger(
      betId,
      null
    );

    if (!parsedBetId) {
      return {
        status: false,
        message: "Invalid Bet ID"
      };
    }

    return await betModel.cancelBet(
      parsedBetId,
      adminId
    );
  }

  // Always scoped to one match (plus an optional date filter), which in
  // practice bounds this to a few hundred rows at most -- returning
  // everything matching the filter lets the frontend paginate and sort
  // client-side instead of losing sort order across server-side pages.
  async getBetList(query) {
    const filters = {
      match_id: query.match_id ? parsePositiveInteger(query.match_id, null) : null,
      day_type: query.day_type ? Number(query.day_type) : null,
      ddate: query.ddate || null,
      from_date: query.from_date || null,
      to_date: query.to_date || null,
    };

    const data = await betModel.getBetList(filters);

    data.forEach((bet) => {
      bet.match_time = parseJsonArray(bet.match_time);
      bet.win_ratio = parseJsonArray(bet.win_ratio, true);
    });

    return {
      status: true,
      message: "Bet list fetched successfully",
      total: data.length,
      data
    };
  }

  async searchMatches(query) {
    const q = String(query || "").trim();
    const rows = await betModel.searchMatches(q);
    return {
      status: true,
      message: "Matches searched successfully",
      data: rows
    };
  }
}

module.exports = new BetService();
