const { getRedisClient } = require("../config/redis");
const manageMatchModel = require("../models/manageMatchModel");
const { clearUpcomingMatchesCache } = require("../utils/cacheHelper");
const { notifyUsers } = require("../helpers/notifyUser");

const CACHE_TTL_SECONDS = 60;

const parsePositiveInteger = (value, defaultValue) => {
  const parsedValue = Number.parseInt(value, 10);

  if (!Number.isInteger(parsedValue) || parsedValue < 1) {
    return defaultValue;
  }

  return parsedValue;
};

const parseInteger = (value) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsedValue = Number.parseInt(value, 10);
  return Number.isInteger(parsedValue) ? parsedValue : null;
};

const parseIntegerWithDefault = (value, defaultValue) => {
  const parsedValue = parseInteger(value);
  return parsedValue === null ? defaultValue : parsedValue;
};

const normalizeArrayField = (value) => {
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
};



class ManageMatchService {
  // async getUpcomingMatches(query) {
  //   const page = parsePositiveInteger(query.page, 1);
  //   const limit = parsePositiveInteger(query.limit, 10);
  //   const offset = (page - 1) * limit;
  //   const cacheKey = `manage_match:upcoming_matches:page:${page}:limit:${limit}`;
  //   const redisClient = getRedisClient();

  //   if (redisClient?.isOpen) {
  //     try {
  //       const cachedData = await redisClient.get(cacheKey);

  //       if (cachedData) {
  //         return JSON.parse(cachedData);
  //       }
  //     } catch (error) {
  //       console.error("Failed to read upcoming matches from Redis:", error.message);
  //     }
  //   }

  //   const [total, data] = await Promise.all([
  //     manageMatchModel.countUpcomingMatches(),
  //     manageMatchModel.getUpcomingMatches(limit, offset)
  //   ]);

  //   const formattedData = data.map((match) => ({
  //     ...match,
  //     match_time: parseJsonField(match.match_time, []),
  //     win_ratio: parseJsonField(match.win_ratio, [])
  //   }));

  //   const response = {
  //     status: true,
  //     message: "Upcoming matches fetched successfully",
  //     total,
  //     page,
  //     limit,
  //     data: formattedData
  //   };

  //   if (redisClient?.isOpen) {
  //     try {
  //       await redisClient.set(cacheKey, JSON.stringify(response), {
  //         EX: CACHE_TTL_SECONDS
  //       });
  //     } catch (error) {
  //       console.error("Failed to store upcoming matches in Redis:", error.message);
  //     }
  //   }

  //   return response;
  // }

async getUpcomingMatches(query) {
  const page = parsePositiveInteger(query.page, 1);
const limit = parsePositiveInteger(
  query.pageSize || query.limit,
  10
);
  const search = query.search || "";
  const status = query.status || "";
  const offset = (page - 1) * limit;
  const cacheKey =
    `manage_match:upcoming_matches:` +
    `page:${page}:limit:${limit}:` +
    `search:${search}:status:${status}`;
  const redisClient = getRedisClient();

  if (redisClient?.isOpen) {

    try {

      const cachedData = await redisClient.get(cacheKey);

      if (cachedData) {
        return JSON.parse(cachedData);
      }

    } catch (error) {

      console.error(
        "Failed to read upcoming matches from Redis:",
        error.message
      );

    }
  }

  const [total, data] = await Promise.all([

    manageMatchModel.countUpcomingMatches({
      search,
      status,
    }),

    manageMatchModel.getUpcomingMatches({
      limit,
      offset,
      search,
      status,
    })

  ]);

  const formattedData = data.map((match) => ({
    ...match,
    // parseJsonField falls back to returning the RAW STRING on a parse
    // failure, not the fallback value -- meaning a legacy/malformed
    // match_time or win_ratio (e.g. a plain time string instead of a
    // JSON array, likely from older rows) came back to the frontend as
    // a bare string instead of []. The frontend table unconditionally
    // does match_time[0] and match_time.slice(1).filter(...), which
    // throws once .slice(1) returns a string with no .filter method --
    // crashing the whole row render and surfacing as this route's
    // generic error page. normalizeArrayField (below) actually
    // guarantees an array back (comma-splits a non-JSON string, or
    // falls back to [] if that's empty too).
    match_time: normalizeArrayField(match.match_time),
    win_ratio: normalizeArrayField(match.win_ratio)
  }));

  const response = {
    status: true,
    message: "Upcoming matches fetched successfully",
    total,
    page,
    limit,
    data: formattedData
  };

  if (redisClient?.isOpen) {

    try {

      await redisClient.set(
        cacheKey,
        JSON.stringify(response),
        {
          EX: CACHE_TTL_SECONDS
        }
      );

    } catch (error) {

      console.error(
        "Failed to store upcoming matches in Redis:",
        error.message
      );

    }
  }

  return response;
}

  async getMatchDetails(matchId) {
    const parsedMatchId = Number.parseInt(matchId, 10);

    if (!Number.isInteger(parsedMatchId) || parsedMatchId < 1) {
      return {
        status: false,
        message: "Invalid match ID"
      };
    }

    const match = await manageMatchModel.getMatchDetails(parsedMatchId);

    if (!match) {
      return {
        status: false,
        message: "Match not found"
      };
    }

    const [teamOneCount, teamTwoCount, totalUsers] = await Promise.all([
      manageMatchModel.countUsersByTeam(parsedMatchId, match.team_one_id),
      manageMatchModel.countUsersByTeam(parsedMatchId, match.team_two_id),
      manageMatchModel.countTotalUsers(parsedMatchId)
    ]);

    const teamOnePercent = totalUsers
      ? ((teamOneCount / totalUsers) * 100).toFixed(1)
      : "0.0";

    const teamTwoPercent = totalUsers
      ? ((teamTwoCount / totalUsers) * 100).toFixed(1)
      : "0.0";

    return {
      status: true,
      message: "Match ratio fetched successfully",
      data: {
        match_name: match.match_name,
        venue: match.venue,
        match_date: match.match_date,
        match_time: normalizeArrayField(match.match_time),
        teamOne: {
          id: match.team_one_id,
          name: match.team_one_name,
          logo: match.team_one_logo,
          percentage: teamOnePercent
        },
        teamTwo: {
          id: match.team_two_id,
          name: match.team_two_name,
          logo: match.team_two_logo,
          percentage: teamTwoPercent
        },
        totalUsers
      }
    };
  }

  async addMatch(body = {}, userId) {
    const matchTime = normalizeArrayField(body.match_time);
    const winRatio = normalizeArrayField(body.win_ratio);
    const matchName = body.match_name ? body.match_name.trim() : "";
    const matchAddress = body.match_address ? body.match_address.trim() : "";
    const teamOneName = parseInteger(body.team_one_name);
    const teamTwoName = parseInteger(body.team_two_name);

    if (!userId) {
      return {
        status: false,
        message: "Unauthorized"
      };
    }

    if (!matchName) {
      return { status: false, message: "Match Name is required" };
    }

    if (!teamOneName) {
      return { status: false, message: "Team One must be a valid integer" };
    }

    if (!teamTwoName) {
      return { status: false, message: "Team Two must be a valid integer" };
    }

    if (teamOneName === teamTwoName) {
      return { status: false, message: "Team One and Team Two cannot be same" };
    }

    if (!body.match_date) {
      return { status: false, message: "Date is required" };
    }

    if (matchTime.length === 0) {
      return { status: false, message: "Time is required" };
    }

    if (winRatio.length === 0) {
      return { status: false, message: "Win Ratio is required" };
    }

    if (!matchAddress) {
      return { status: false, message: "Address is required" };
    }

    if (!body.max_bet) {
      return { status: false, message: "Max Bet is required" };
    }

    const ext_time = matchTime.length > 1 ? 1 : 0;


    const result = await manageMatchModel.addMatch({
      match_name: matchName,
      team_one_name: teamOneName,
      team_two_name: teamTwoName,
      match_date: body.match_date,
      match_time: JSON.stringify(matchTime),
      isHomePage: body.isHomePage || 0,
      status: body.status !== undefined && body.status !== null ? Number(body.status) : 0,
      isLive: body.isLive !== undefined && body.isLive !== null ? Number(body.isLive) : 1,
      match_title: matchName,
      match_address: matchAddress,
      win_ratio: JSON.stringify(winRatio),
      max_bet: body.max_bet,
      userBy: userId,
      ext_time: ext_time
    });

    await clearUpcomingMatchesCache();

    return {
      status: true,
      message: "Match added successfully",
      data: {
        matchId: result.insertId
      }
    };
  }

  async updateMatch(id, body = {}, userId) {
    const matchId = parseInteger(id);
    const matchTime = normalizeArrayField(body.match_time);
    const winRatio = normalizeArrayField(body.win_ratio);
    const matchName = body.match_name ? body.match_name.trim() : "";
    const matchAddress = body.match_address ? body.match_address.trim() : "";
    const teamOneName = parseInteger(body.team_one_name);
    const teamTwoName = parseInteger(body.team_two_name);

    if (!userId) {
      return {
        status: false,
        message: "Unauthorized"
      };
    }

    if (!matchId) {
      return { status: false, message: "Invalid match ID" };
    }

    if (!matchName) {
      return { status: false, message: "Match Name is required" };
    }

    if (!teamOneName) {
      return { status: false, message: "Team One must be a valid integer" };
    }

    if (!teamTwoName) {
      return { status: false, message: "Team Two must be a valid integer" };
    }

    if (teamOneName === teamTwoName) {
      return { status: false, message: "Team One and Team Two cannot be same" };
    }

    if (!body.match_date) {
      return { status: false, message: "Date is required" };
    }

    if (matchTime.length === 0) {
      return { status: false, message: "Time is required" };
    }

    if (winRatio.length === 0) {
      return { status: false, message: "Win Ratio is required" };
    }

    if (!matchAddress) {
      return { status: false, message: "Address is required" };
    }

    const statusVal =
      body.status !== undefined && body.status !== null && body.status !== ''
        ? parseInteger(body.status)
        : null;

    const currentTeams = await manageMatchModel.getMatchTeams(matchId);
    if (!currentTeams) {
      return { status: false, message: "Match not found" };
    }
    const teamsChanging =
      Number(currentTeams.team_one_name) !== teamOneName ||
      Number(currentTeams.team_two_name) !== teamTwoName;
    if (teamsChanging) {
      const activeBets = await manageMatchModel.hasActiveBets(matchId);
      if (activeBets) {
        return {
          status: false,
          message: "Teams cannot be changed while active bets exist on this match"
        };
      }
    }

    const result = await manageMatchModel.updateMatch(matchId, {
      match_name: matchName,
      team_one_name: teamOneName,
      team_two_name: teamTwoName,
      match_date: body.match_date,
      match_time: JSON.stringify(matchTime),
      status: statusVal,
      isHomePage: parseIntegerWithDefault(body.timer || body.isHomePage, 0),
      match_title: matchName,
      match_address: matchAddress,
      win_ratio: JSON.stringify(winRatio),
      max_bet: parseIntegerWithDefault(body.max_bet, 0),
      userBy: userId,
      ext_time: matchTime.length > 1 ? 1 : 0
    });

    if (result.affectedRows === 0) {
      return {
        status: false,
        message: "Match not found"
      };
    }

    await clearUpcomingMatchesCache();

    return {
      status: true,
      message: "Match updated successfully",
      data: {
        matchId
      }
    };
  }

  // Cancels an upcoming match and refunds active bet wallet/bonus amounts.
  async cancelMatch(id) {

    // Convert incoming match id into integer
    const matchId = parseInteger(id);

    // Validate match id
    if (!matchId) {
      return {
        status: false,
        message: "Invalid match ID"
      };
    }

    // Fetch match details from database
    const match = await manageMatchModel.getMatchById(matchId);

    // Check if match exists
    if (!match) {
      return {
        status: false,
        message: "Match not found"
      };
    }

    // Check if match is already cancelled
    // cancel = 0 means cancelled
    if (Number(match.cancel) === 0) {
      return {
        status: false,
        message: "Match is already cancelled"
      };
    }

    // Check if winner is already announced for this match
    // If winner exists then cancellation is not allowed
    const winnerExists = await manageMatchModel.winnerExists(matchId);

    if (winnerExists) {
      return {
        status: false,
        message: "Unable to cancel. Winner has already announced."
      };
    }

    // Capture affected users BEFORE the cancel flips their bet status to 0,
    // so we can fanout a "match cancelled" toast after commit.
    const affectedUserIds = await manageMatchModel.getActiveBetUserIds(matchId);

    // Main business logic:
    // - Start DB transaction
    // - Cancel match
    // - Cancel active bets
    // - Refund wallet amount
    // - Refund bonus amount
    // - Insert transaction history
    // - Insert bonus history
    // - Commit / rollback transaction
    const result = await manageMatchModel.cancelMatchWithRefunds(matchId);

    // Clear Redis cache so updated match data loads from DB
    await clearUpcomingMatchesCache();

    // Fire fanout toast to all affected users (fire-and-forget, chunked).
    notifyUsers(affectedUserIds, 'match_cancelled', {
      match_id: matchId,
      match_name: match.match_name || '',
    });

    // Send success response
    return {
      status: true,
      message: "Match cancelled and refunds processed successfully",

      // Extra response data
      data: {
        matchId,

        // Total cancelled bets count
        cancelledBets: result.cancelledBets,

        // Total wallet refund entries
        walletRefunds: result.walletRefunds,

        // Total bonus refund entries
        bonusRefunds: result.bonusRefunds
      }
    };
  }

  // Marks an upcoming match as past by changing status to 2.
  async markAsPast(id) {
    const matchId = parseInteger(id);

    if (!matchId) {
      return {
        status: false,
        message: "Invalid match ID"
      };
    }

    const match = await manageMatchModel.getMatchById(matchId);

    if (!match) {
      return {
        status: false,
        message: "Match not found"
      };
    }

    if (Number(match.status) === 2) {
      return {
        status: false,
        message: "Match is already marked as past"
      };
    }

    const result = await manageMatchModel.markAsPast(matchId);

    if (result.affectedRows === 0) {
      return {
        status: false,
        message: "Match not found"
      };
    }

    await clearUpcomingMatchesCache();

    return {
      status: true,
      message: "Match marked as past successfully",
      data: {
        matchId
      }
    };
  }
   async changeStatus(id) {
  try {

    // 1. Check if match exists
    const match = await manageMatchModel.getById(id);

    if (!match) {
      return {
        status: false,
        message: "Match not found"
      };
    }

    // 2. Handle NULL safely
    const currentStatus = match.status ?? 0;

    // 3. Toggle status
    const newStatus = currentStatus === 1 ? 0 : 1;

    // 4. Update DB
    await manageMatchModel.updateStatus(id, newStatus);

    await clearUpcomingMatchesCache();

    // 6. Return response
    return {
      status: true,
      message: "Match status updated successfully",
      data: {
        id,
        status: newStatus
      }
    };

  } catch (error) {
    throw error;
  }
}

async changeLiveStatus(id) {
  try {

    const match = await manageMatchModel.getById(id);

    if (!match) {
      return {
        status: false,
        message: "Match not found"
      };
    }

   
    const currentLive = match.isLive ?? 0;
    const newLive = currentLive === 1 ? 0 : 1;

    await manageMatchModel.updateLiveStatus(id, newLive);

    
    await clearUpcomingMatchesCache();

    return {
      status: true,
      message: "Live status updated successfully",
      data: {
        id,
        isLive: newLive
      }
    };

  } catch (error) {
    throw error;
  }
} 
}

module.exports = new ManageMatchService();
