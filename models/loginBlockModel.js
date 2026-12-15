const moment = require("moment-timezone");
const db = require("../config/database");

// Blocks made by the user API after 3 wrong-password logins from one IP in 5 minutes
// (table tbl_login_block, from the user API's sql/20261128-login-block.sql). One event blocks an IP and the
// phone numbers tried from it for an hour; the rows of one event share an event_key.
//
// Times in this table are India time strings, so "now" is made the same way here. This pool returns DATETIME
// columns as plain strings (dateStrings), so nothing is shifted on the way back.
const istNow = () => moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss");

const SCOPES = {
  both: ["ip", "phone"],
  ip: ["ip"],
  phone: ["phone"],
};

class LoginBlockModel {
  // Events, newest first, each with its rows (the IP and the phones). status 'active' lists the events that
  // still have a live block; 'all' also lists released and ended ones. search matches an IP or a phone.
  async list({ page = 1, limit = 20, status = "active", search = "" } = {}) {
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const offset = (pageNum - 1) * limitNum;
    const now = istNow();
    const term = String(search || "").trim().slice(0, 45);

    const where = [];
    const params = [];
    if (status !== "all") {
      where.push("released_at IS NULL AND blocked_until > ?");
      params.push(now);
    }
    if (term) {
      where.push("event_key IN (SELECT event_key FROM tbl_login_block WHERE block_value LIKE ?)");
      params.push(`%${term}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [[{ total }]] = await db.query(
      `SELECT COUNT(DISTINCT event_key) AS total FROM tbl_login_block ${whereSql}`,
      params
    );

    const [events] = await db.query(
      `SELECT event_key, MAX(blocked_at) AS blocked_at
       FROM tbl_login_block ${whereSql}
       GROUP BY event_key
       ORDER BY blocked_at DESC, event_key
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    let rows = [];
    if (events.length) {
      [rows] = await db.query(
        `SELECT b.id, b.event_key, b.block_type, b.block_value, b.user_id, b.failed_count,
                b.blocked_at, b.blocked_until, b.released_at, b.released_by_admin_id, b.released_by_name,
                r.first_name, r.last_name,
                CASE
                  WHEN b.released_at IS NOT NULL THEN 'released'
                  WHEN b.blocked_until <= ? THEN 'expired'
                  ELSE 'active'
                END AS status
         FROM tbl_login_block b
         LEFT JOIN tbl_registration r ON r.id = b.user_id
         WHERE b.event_key IN (?)
         ORDER BY b.blocked_at DESC, b.block_type`,
        [now, events.map((event) => event.event_key)]
      );
    }

    return {
      rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: Number(total) || 0,
        totalPages: Math.max(1, Math.ceil((Number(total) || 0) / limitNum)),
      },
    };
  }

  // Ends the live blocks of one event early: both the IP and the phones, or only one kind. Returns how many
  // rows were released (0 = nothing left to release).
  async unblock({ eventKey, scope, adminId, adminName }) {
    const types = SCOPES[scope];
    const now = istNow();
    const [result] = await db.query(
      `UPDATE tbl_login_block
       SET released_at = ?, released_by_admin_id = ?, released_by_name = ?
       WHERE event_key = ? AND block_type IN (?) AND released_at IS NULL AND blocked_until > ?`,
      [now, adminId, adminName, eventKey, types, now]
    );
    return result.affectedRows;
  }

  async getAdminName(adminId) {
    const [rows] = await db.query("SELECT name FROM tbl_admin WHERE id = ?", [Number(adminId)]);
    return rows[0]?.name || null;
  }
}

LoginBlockModel.SCOPES = Object.keys(SCOPES);
module.exports = new LoginBlockModel();
