// services/teamService.js

const teamModel = require("../models/teamModel");

class TeamService {
  // ADD TEAM SERVICE
  async addTeam(body, file, user) {
    // Extract required and optional fields from request body
    const {
      team_name
    } = body;

    // Check if team_name is missing
    if (!team_name) {
    return {
        status: false,
        message: "Team name is required"
    };
    }
    

    // Check if team_name is empty string or only spaces
    if (team_name.trim() === "") {
    return {
        status: false,
        message: "Team name cannot be empty"
    };
    }

    // Check if team already exists (case-insensitive)
    const existingTeam = await teamModel.getTeamByName(team_name);
    if (existingTeam) {
      return {
        status: false,
        message: "Team already exists with this name"
      };
    }

    // Team logo handling: if image uploaded -> use filename, else -> null
    const teamLogo = file ? file.filename : null;

    if (!teamLogo) {
      return {
        status: false,
        message: "Team logo is required"
      };
    }

    // Insert new team into database
    const result = await teamModel.addTeam({
      team_name: team_name.trim(),    // Team name
      team_logo: teamLogo,            // Team logo filename (optional)
      userBy: user.id,                // Logged-in user/admin 
    });

    // Return success response with inserted team ID
    return {
      status: true,
      message: "Team added successfully",
      data: {
        teamId: result.insertId,
        team_name: team_name.trim(),
        team_logo: teamLogo
      }
    };
  }

  // EDIT TEAM SERVICE
  async editTeam(body, file, teamId) {
    // Extract required fields from request body
    const { team_name } = body;

    // Fetch existing team from database using team ID
    // This helps us:
    // 1. Check if team exists
    // 2. Keep old logo if no new logo uploaded
    const existingTeam = await teamModel.getTeamById(teamId);

    // If team does not exist, return error
    if (!existingTeam) {
      return {
        status: false,
        message: "Team not found"
      };
    }

    // Validate team name if provided
    if (team_name !== undefined) {
      const trimmedName = team_name.trim();

      if (!trimmedName) {
        return {
          status: false,
          message: "Team name cannot be empty"
        };
      }

      // Check duplicate team name (case-insensitive)
      if (trimmedName.toLowerCase() !== existingTeam.team_name.toLowerCase()) {
        const duplicate = await teamModel.getTeamByName(trimmedName);
        if (duplicate) {
          return {
            status: false,
            message: "Team already exists with this name"
          };
        }
      }
    }

    // Logo handling:
    // If new logo uploaded -> use new logo
    // Else -> keep old existing logo
    const team_logo = file ? file.filename : existingTeam.team_logo;

    // Update team in database
    await teamModel.editTeam(teamId, {
      team_name: team_name !== undefined ? team_name.trim() : existingTeam.team_name,
      team_logo
    });

    // Return success response
    return {
      status: true,
      message: "Team updated successfully",
      data: {
        teamId,
        team_name: team_name !== undefined ? team_name.trim() : existingTeam.team_name,
        team_logo
      }
    };
  }
}

module.exports = new TeamService();
