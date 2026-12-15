const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

class TeamModel {

  // Check if team exists (case-insensitive)
  async getTeamByName(teamName) {
    teamName = teamName.trim();
        const query = `
        SELECT id FROM tbl_team
        WHERE LOWER(team_name) = LOWER(?)
        LIMIT 1
        `;

    const [rows] = await pool.execute(query, [teamName]);
    return rows[0] || null;
  }

  // Get team by ID
  async getTeamById(teamId) {
    const query = `
      SELECT id, team_name
      FROM tbl_team
      WHERE id = ?
    `;

    const [rows] = await pool.execute(query, [teamId]);
    return rows[0] || null;
  }

  // Add new team
  async addTeam(data) {
    const {
      team_name,
      team_logo,
      userBy
    } = data;

    const query = `
      INSERT INTO tbl_team
      (team_name, team_logo, status, userBy, modified)
      VALUES (?, ?, 1, ?, ?)
    `;

    try {
      const [result] = await pool.execute(query, [
        team_name,
        team_logo || null,
        userBy,
        getISTTime()
      ]);

      return result;

    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        throw new Error("Team already exists");
      }
      throw error;
    }
  }

  async editTeam(teamId, data) {
    const { team_name, team_logo } = data;

    // Build dynamic update query
    let query = `UPDATE tbl_team SET `;
    let updateFields = [];
    let params = [];

    if (team_name !== undefined) {
      updateFields.push(`team_name = ?`);
      params.push(team_name);
    }

    if (team_logo !== undefined) {
      updateFields.push(`team_logo = ?`);
      params.push(team_logo);
    }

    // Always update modified timestamp
    updateFields.push(`modified = ?`);
    params.push(getISTTime());

    query += updateFields.join(", ") + ` WHERE id = ?`;
    params.push(teamId);

    try {
      const [result] = await pool.execute(query, params);
      return result;
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        throw new Error("Team already exists");
      }
      throw error;
    }
  }
}

module.exports = new TeamModel();
