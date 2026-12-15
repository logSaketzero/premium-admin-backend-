// services/matchService.js

const matchModel = require("../models/matchModel");

class MatchService {
  async getAllMatches() {
    const data = await matchModel.getAllMatches();

    return {
      success: true,
      message: "Match team list fetched successfully",
      data
    };
  }

  async getTeamListing(query) {
  const { search, page, limit, status } = query;

  const data = await matchModel.getTeamListing({
    search,
    page: Number(page) || 1,
    limit: Number(limit) || 30,
    status
  });

  return {
    success: true,
    message: "Team list fetched successfully",
    data: data.rows,
    total: data.total
  };
}

async deleteTeam(id) {
  const result = await matchModel.deleteTeam(id);

  if (result.affectedRows === 0) {
    return {
      success: false,
      message: "Team already deleted or not found"
    };
  }

  return {
    success: true,
    message: "Team deleted successfully"
  };
}
async getAllMatches(search) {
  const data = await matchModel.getAllMatches(search);

  return {
    success: true,
    message: "Match team list fetched successfully",
    data
  };
}


  async changeStatus(id) {
  const result = await matchModel.changeStatus(id);

  if (result.affectedRows === 0) {
    return {
      success: false,
      message: "Team not found"
    };
  }

  return {
    success: true,
    message: "Status changed successfully"
  };
}

async archiveTeam(id) {
  const result = await matchModel.archiveTeam(id);

  if (result.affectedRows === 0) {
    return {
      success: false,
      message: "Team not found"
    };
  }

  return {
    success: true,
    message: "Team archive status changed successfully"
  };
}

}

module.exports = new MatchService();