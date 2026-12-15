const manageMatchService = require("../services/manageMatchService");

class ManageMatchController {
  async getUpcomingMatches(req, res, next) {
    try {
      const result = await manageMatchService.getUpcomingMatches(req.query);
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      return next(error);
    }
  }

   async changeStatus(req, res, next) {
    try {
      const { id } = req.params;

      // 🔹 Validation
      if (!id || isNaN(id)) {
        return res.status(400).json({
          status: false,
          message: "Invalid match ID"
        });
      }

      const result = await manageMatchService.changeStatus(Number(id));

      if (!result.status) {
        return res.status(404).json(result);
      }

      return res.status(200).json(result);

    } catch (error) {
      return next(error);
    }
  }

  async changeLiveStatus(req, res, next) {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return res.status(400).json({
        status: false,
        message: "Invalid match ID"
      });
    }

    const result = await manageMatchService.changeLiveStatus(Number(id));

    if (!result.status) {
      return res.status(404).json(result);
    }

    return res.status(200).json(result);

  } catch (error) {
    next(error);
  }
}



  

  async getMatchDetails(req, res, next) {
    try {
      const matchId = req.params.matchId;

      const result = await manageMatchService.getMatchDetails(matchId);
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      next(error);
    }
  }

  async addMatch(req, res, next) {
    try {
      const userId = req.user?.id;

      const result = await manageMatchService.addMatch(req.body, userId);
      const statusCode = result.status ? 201 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      next(error);
    }
  }

  async updateMatch(req, res, next) {
    try {
      const userId = req.user?.id;
      const result = await manageMatchService.updateMatch(
        req.params.id,
        req.body,
        userId
      );
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      next(error);
    }
  }

  async cancelMatch(req, res, next) {
    try {
      const result = await manageMatchService.cancelMatch(req.params.id);
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      next(error);
    }
  }

  async markAsPast(req, res, next) {
    try {
      const result = await manageMatchService.markAsPast(req.params.id);
      const statusCode = result.status ? 200 : 400;

      return res.status(statusCode).json(result);
    } catch (error) {
      next(error);
    }
  }

}

module.exports = new ManageMatchController();
