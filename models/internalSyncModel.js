const pool = require("../config/database");
const { getISTTime } = require("../utils/timeHelper");
const encryptMatchId = require("../utils/encryptMatchId");
const AppError = require("../errors/AppError");

const ENTITY = Object.freeze({ TEAM: "team", MATCH: "match" });

const gamingHelperWinRatio = (matchTime) => {
  let timeSlots = matchTime;

  if (typeof matchTime === "string") {
    try {
      timeSlots = JSON.parse(matchTime);
    } catch (_error) {
      timeSlots = [matchTime];
    }
  }

  if (!Array.isArray(timeSlots)) timeSlots = [timeSlots];
  if (timeSlots.length === 0) timeSlots = [null];

  // Playcode owns the match schedule, but Gaming Helper has its own fixed
  // ratio rule for synced matches: first time slot is 98%, later slots are 80%.
  return JSON.stringify(timeSlots.map((_, index) => (index === 0 ? "98" : "80")));
};

class InternalSyncModel {
  async getMappedId(connection, type, playcodeId) {
    const [rows] = await connection.execute(
      `SELECT gaming_helper_id FROM tbl_playcode_sync_map WHERE entity_type = ? AND playcode_id = ? LIMIT 1`,
      [type, playcodeId]
    );
    return rows[0]?.gaming_helper_id || null;
  }

  async createMap(connection, type, playcodeId, gamingHelperId) {
    await connection.execute(
      `INSERT INTO tbl_playcode_sync_map (entity_type, playcode_id, gaming_helper_id)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE gaming_helper_id = VALUES(gaming_helper_id), updated_at = CURRENT_TIMESTAMP`,
      [type, playcodeId, gamingHelperId]
    );
  }

  async findLegacyId(connection, type, playcodeId) {
    const table = type === ENTITY.TEAM ? "tbl_team" : "tbl_upcoming_match";
    const column = type === ENTITY.TEAM ? "playcode_team_id" : "playcode_match_id";
    const [rows] = await connection.execute(`SELECT id FROM ${table} WHERE ${column} = ? ORDER BY id ASC`, [playcodeId]);
    if (rows.length > 1) {
      throw new AppError(`Multiple legacy Gaming Helper ${type} mappings exist for Playcode ID ${playcodeId}; reconcile them before syncing this record`, 409);
    }
    if (!rows[0]) return null;
    await this.createMap(connection, type, playcodeId, rows[0].id);
    return rows[0].id;
  }

  async mappedIdOrLegacy(connection, type, playcodeId) {
    return (await this.getMappedId(connection, type, playcodeId)) || this.findLegacyId(connection, type, playcodeId);
  }

  async findUnmappedTeamByName(connection, teamName) {
    const [rows] = await connection.execute(
      `SELECT t.id
       FROM tbl_team AS t
       LEFT JOIN tbl_playcode_sync_map AS m
         ON m.entity_type = 'team' AND m.gaming_helper_id = t.id
       WHERE LOWER(TRIM(t.team_name)) = LOWER(TRIM(?))
         AND t.playcode_team_id IS NULL
         AND m.gaming_helper_id IS NULL
       ORDER BY t.id ASC
       LIMIT 1`,
      [teamName]
    );

    return rows[0]?.id || null;
  }

  async upsertTeam(team) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const status = team.status === undefined || team.status === null || team.status === ""
        ? "1" : (Number(team.status) === 1 ? "1" : "0");
      const archive = Number(team.archive) === 1 ? "1" : "0";
      let localId = await this.mappedIdOrLegacy(connection, ENTITY.TEAM, team.id);
      if (!localId) {
        localId = await this.findUnmappedTeamByName(connection, team.team_name);
      }
      if (localId) {
        await connection.execute(
          `UPDATE tbl_team SET team_name = ?, team_logo = ?, status = ?, archive = ?, userBy = ?, modified = ?, playcode_team_id = ? WHERE id = ?`,
          [team.team_name, team.team_logo ?? null, status, archive, team.userBy ?? null, team.modified || getISTTime(), team.id, localId]
        );
        await this.createMap(connection, ENTITY.TEAM, team.id, localId);
      } else {
        const [result] = await connection.execute(
          `INSERT INTO tbl_team (team_name, team_logo, status, archive, userBy, modified, playcode_team_id) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [team.team_name, team.team_logo ?? null, status, archive, team.userBy ?? null, team.modified || getISTTime(), team.id]
        );
        localId = result.insertId;
        await this.createMap(connection, ENTITY.TEAM, team.id, localId);
      }
      await connection.commit();
      return { id: localId, playcode_team_id: team.id };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async getTeam(playcodeTeamId) {
    const connection = await pool.getConnection();
    try {
      const localId = await this.mappedIdOrLegacy(connection, ENTITY.TEAM, playcodeTeamId);
      if (!localId) return null;
      const [rows] = await connection.execute("SELECT * FROM tbl_team WHERE id = ? LIMIT 1", [localId]);
      return rows[0] || null;
    } finally { connection.release(); }
  }

  async updateTeamField(playcodeTeamId, field, value, userBy) {
    const connection = await pool.getConnection();
    try {
      const localId = await this.mappedIdOrLegacy(connection, ENTITY.TEAM, playcodeTeamId);
      if (!localId) return { affectedRows: 0 };
      const [result] = await connection.execute(
        `UPDATE tbl_team SET ${field} = ?, userBy = COALESCE(?, userBy), modified = ? WHERE id = ?`,
        [value, userBy ?? null, getISTTime(), localId]
      );
      return result;
    } finally { connection.release(); }
  }

  async getMatch(playcodeMatchId) {
    const connection = await pool.getConnection();
    try {
      const localId = await this.mappedIdOrLegacy(connection, ENTITY.MATCH, playcodeMatchId);
      if (!localId) return null;
      const [rows] = await connection.execute("SELECT * FROM tbl_upcoming_match WHERE id = ? LIMIT 1", [localId]);
      return rows[0] || null;
    } finally { connection.release(); }
  }

  async resolveTeamIds(playcodeFirstId, playcodeSecondId, firstTeamName, secondTeamName) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      let firstId = await this.mappedIdOrLegacy(connection, ENTITY.TEAM, playcodeFirstId);
      let secondId = await this.mappedIdOrLegacy(connection, ENTITY.TEAM, playcodeSecondId);

      if (!firstId && firstTeamName) {
        firstId = await this.findUnmappedTeamByName(connection, firstTeamName);
        if (firstId) {
          await connection.execute("UPDATE tbl_team SET playcode_team_id = ? WHERE id = ?", [playcodeFirstId, firstId]);
          await this.createMap(connection, ENTITY.TEAM, playcodeFirstId, firstId);
        }
      }

      if (!secondId && secondTeamName) {
        secondId = await this.findUnmappedTeamByName(connection, secondTeamName);
        if (secondId) {
          await connection.execute("UPDATE tbl_team SET playcode_team_id = ? WHERE id = ?", [playcodeSecondId, secondId]);
          await this.createMap(connection, ENTITY.TEAM, playcodeSecondId, secondId);
        }
      }

      await connection.commit();
      return {
        firstId,
        secondId,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally { connection.release(); }
  }

  // A match an admin already made by hand in Gaming Helper (no Playcode link yet) for the same two teams,
  // date and time. Used so a sync that arrives late (after the admin created the match during an outage)
  // links to it instead of creating a second one.
  async findUnlinkedMatch(connection, match) {
    if (!match.team_one_name || !match.team_two_name || !match.match_date || !match.match_time) return null;
    const [rows] = await connection.execute(
      `SELECT m.id
         FROM tbl_upcoming_match AS m
         LEFT JOIN tbl_playcode_sync_map AS s ON s.entity_type = 'match' AND s.gaming_helper_id = m.id
        WHERE m.playcode_match_id IS NULL AND s.gaming_helper_id IS NULL
          AND m.team_one_name = ? AND m.team_two_name = ? AND m.match_date = ? AND m.match_time = ?
        ORDER BY m.id ASC
        LIMIT 1`,
      [match.team_one_name, match.team_two_name, match.match_date, String(match.match_time)]
    );
    return rows[0]?.id || null;
  }

  async upsertMatch(match, operation = "create") {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      let localId = await this.mappedIdOrLegacy(connection, ENTITY.MATCH, match.id);
      if (!localId) {
        // No link yet. If the same match already exists unlinked (made by hand), link it and change nothing
        // else: it may already have bets, so its status, ratio and times are left exactly as they are.
        const existingId = await this.findUnlinkedMatch(connection, match);
        if (existingId) {
          await connection.execute("UPDATE tbl_upcoming_match SET playcode_match_id = ? WHERE id = ?", [match.id, existingId]);
          await this.createMap(connection, ENTITY.MATCH, match.id, existingId);
          await connection.commit();
          return { id: existingId, playcode_match_id: match.id, linked_existing: true };
        }
      }
      if (!localId && operation !== "create") throw new AppError("Playcode match mapping not found; reconcile this match before updating", 404);
      const values = [match.match_name, match.team_one_name, match.team_two_name, match.match_date, match.match_time,
        match.isHomePage ?? 0, match.status ?? 0, match.isLive ?? 0, match.match_title ?? match.match_name,
        match.match_address ?? null, gamingHelperWinRatio(match.match_time), match.max_bet ?? 0, match.userBy ?? null,
        match.modified || getISTTime(), match.ext_time ?? 0, match.cancel ?? 1];
      if (localId) {
        await connection.execute(
          `UPDATE tbl_upcoming_match SET match_name = ?, team_one_name = ?, team_two_name = ?, match_date = ?, match_time = ?, isHomePage = ?, status = ?, isLive = ?, match_title = ?, match_address = ?, win_ratio = ?, max_bet = ?, userBy = ?, modified = ?, ext_time = ?, cancel = ?, playcode_match_id = ? WHERE id = ?`,
          [...values, match.id, localId]
        );
      } else {
        const [result] = await connection.execute(
          `INSERT INTO tbl_upcoming_match (match_name, team_one_name, team_two_name, match_date, match_time, isHomePage, status, isLive, match_title, match_address, win_ratio, max_bet, userBy, modified, ext_time, cancel, playcode_match_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [...values, match.id]
        );
        localId = result.insertId;
        await connection.execute("UPDATE tbl_upcoming_match SET encrypted_id = ? WHERE id = ?", [encryptMatchId(localId), localId]);
        await this.createMap(connection, ENTITY.MATCH, match.id, localId);
      }
      await connection.commit();
      return { id: localId, playcode_match_id: match.id };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally { connection.release(); }
  }

  async updateMatchField(localId, field, value, userBy) {
    const [result] = await pool.execute(
      `UPDATE tbl_upcoming_match SET ${field} = ?, userBy = COALESCE(?, userBy), modified = ? WHERE id = ?`,
      [value, userBy ?? null, getISTTime(), localId]
    );
    return result;
  }
}

module.exports = new InternalSyncModel();
