// controllers/teamController.js

const teamService = require("../services/teamService");

class TeamController {
  // Add new team
  async addTeam(req, res, next) {
    try {
      const result = await teamService.addTeam(req.body, req.file, req.user);
      
      // Return appropriate status code
      const statusCode = result.status ? 201 : 400;
      return res.status(statusCode).json(result);
    } catch (error) {
      return next(error);
    }
  }

  // Edit team
  async editTeam(req, res, next) {
    try {
      const { teamId } = req.params;

      // Validate teamId
      if (!teamId || isNaN(teamId)) {
        return res.status(400).json({
          status: false,
          message: "Invalid team ID"
        });
      }

      const result = await teamService.editTeam(req.body, req.file, parseInt(teamId));
      
      // Return appropriate status code
      const statusCode = result.status ? 200 : 400;
      return res.status(statusCode).json(result);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new TeamController();
