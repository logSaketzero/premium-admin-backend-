// controllers/matchController.js

const matchService = require("../services/matchService");

class MatchController {
async getAllMatches(req, res, next) {
  try {
    const search = req.query.search || "";
    const result = await matchService.getAllMatches(search);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

async getTeamListing(req, res, next) {
  try {
    const search = req.query.search || "";

    // ✅ YAHAN ADD KARNA HAI
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const status = req.query.status || ""


    const result = await matchService.getTeamListing({
      search,
      page,
      limit,
      status
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}    

async deleteTeam(req, res, next) {
  try {
    const result = await matchService.deleteTeam(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

  async changeStatus(req, res, next) {
  try {
    const result = await matchService.changeStatus(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
async archiveTeam(req, res, next) {
  try {
    const result = await matchService.archiveTeam(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

}

module.exports = new MatchController();