const pool = require("../config/database");

/*
| Premium levels (Premium -> Premium Lite -> Superactive), changed by hand.
| Tables: migrations/20261215-premium-levels.sql.
|
| Month totals use the same rules as the rest of the admin panel:
|   deposit  approved (verified = 1), not fake, not a placeholder row; amount deposit_amount_step1, dated approved_date
|   bet      Live Betting tbl_bet.status = 1 AND processing_flag = 0, plus Coin Flip tbl_coin_bet.status = 1; amount
|            `amount`, dated bet_date (the Track Users "valid bet" rule)
*/
const LEVELS = ["premium", "lite", "superactive"];

const totalsSql = (userColumn) => `
  (SELECT COALESCE(SUM(d.deposit_amount_step1), 0) FROM tbl_deposit_list d
    WHERE d.user_id = ${userColumn} AND d.verified = 1 AND d.fake_deposit = 0 AND d.deposit_id NOT LIKE '--%'
      AND d.approved_date >= ? AND d.approved_date < ?) AS deposit_total,
  (SELECT COALESCE(SUM(b.amount), 0) FROM tbl_bet b
    WHERE b.user_id = ${userColumn} AND b.status = 1 AND b.processing_flag = 0
      AND b.bet_date >= ? AND b.bet_date < ?)
  + (SELECT COALESCE(SUM(c.amount), 0) FROM tbl_coin_bet c
    WHERE c.user_id = ${userColumn} AND c.status = 1 AND c.bet_date >= ? AND c.bet_date < ?) AS bet_total`;

const totalsParams = ({ start, end }) => [start, end, start, end, start, end];

class PremiumLevelModel {
  get LEVELS() {
    return LEVELS;
  }

  async getSettings() {
    const [rows] = await pool.query("SELECT name, value FROM tbl_premium_setting");
    return Object.fromEntries(rows.map((r) => [r.name, Number(r.value)]));
  }

  async saveSettings(values, adminId, now) {
    for (const [name, value] of Object.entries(values)) {
      await pool.query(
        `INSERT INTO tbl_premium_setting (name, value, updated_at, updated_by) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at), updated_by = VALUES(updated_by)`,
        [name, String(value), now, adminId]
      );
    }
  }

  async getBenefits() {
    const [rows] = await pool.query(
      "SELECT code, name, description, premium, lite, superactive FROM tbl_premium_benefit ORDER BY sort_order, code"
    );
    return rows.map((r) => ({ ...r, premium: !!r.premium, lite: !!r.lite, superactive: !!r.superactive }));
  }

  async setBenefit(code, level, on) {
    if (!LEVELS.includes(level)) return 0;
    const [result] = await pool.query(`UPDATE tbl_premium_benefit SET \`${level}\` = ? WHERE code = ?`, [on ? 1 : 0, code]);
    return result.affectedRows;
  }

  async warnedMembers() {
    const [rows] = await pool.query(
      "SELECT user_id, level, warning_month FROM tbl_premium_member WHERE status = 'active' AND warning_month IS NOT NULL"
    );
    return rows;
  }

  // Active members with this month's totals (or the warned month's, when there is a warning).
  // level "notmet": Premium / Premium Lite members below this month's target.
  async listMembers({ level, search, page, limit, month, settings }) {
    const where = ["m.status = 'active'"];
    const params = [];
    if (LEVELS.includes(level)) {
      where.push("m.level = ?");
      params.push(level);
    } else if (level === "warned") {
      where.push("m.warning_month IS NOT NULL");
    } else if (level === "notmet") {
      where.push("m.level IN ('premium','lite')");
    }
    if (search) {
      const like = `%${search}%`;
      where.push("(r.phone LIKE ? OR CONCAT(r.first_name, ' ', r.last_name) LIKE ? OR CAST(r.id AS CHAR) = ?)");
      params.push(like, like, search);
    }
    const whereSql = `WHERE ${where.join(" AND ")}`;
    const base = `SELECT m.user_id, r.first_name, r.last_name, r.phone, m.level, m.warning_month, m.warned_at,
              m.level_changed_at, m.activated_at, ${totalsSql("m.user_id")}
         FROM tbl_premium_member m
         JOIN tbl_registration r ON r.id = m.user_id
         ${whereSql}`;
    const baseParams = [...totalsParams(month), ...params];
    // "Not met" needs the totals, so it filters the computed rows.
    const notMet = level === "notmet" ? "WHERE t.deposit_total < ? OR t.bet_total < ?" : "";
    const notMetParams = level === "notmet" ? [Number(settings?.deposit_target) || 0, Number(settings?.bet_target) || 0] : [];

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM (${base}) t ${notMet}`, [
      ...baseParams,
      ...notMetParams,
    ]);
    const [rows] = await pool.query(
      `SELECT * FROM (${base}) t ${notMet}
        ORDER BY (t.warning_month IS NULL), t.activated_at DESC, t.user_id
        LIMIT ? OFFSET ?`,
      [...baseParams, ...notMetParams, Number(limit), (Number(page) - 1) * Number(limit)]
    );
    return { rows, total: Number(total) || 0 };
  }

  async getMember(conn, userId, forUpdate = false) {
    const [[row]] = await conn.query(
      `SELECT user_id, status, level, warning_month FROM tbl_premium_member WHERE user_id = ?${forUpdate ? " FOR UPDATE" : ""}`,
      [userId]
    );
    return row || null;
  }

  async monthTotals(conn, userId, month) {
    const [[row]] = await conn.query(`SELECT ${totalsSql("?")}`, [
      userId, month.start, month.end, userId, month.start, month.end, userId, month.start, month.end,
    ]);
    return { deposit: Number(row.deposit_total) || 0, bet: Number(row.bet_total) || 0 };
  }

  async getHistory(userId) {
    const [rows] = await pool.query(
      `SELECT l.id, l.action, l.from_level, l.to_level, l.month, l.deposit_total, l.bet_total, l.deposit_target,
              l.bet_target, l.note, l.created_at, COALESCE(TRIM(a.user_name), l.admin_name) AS admin_name
         FROM tbl_premium_level_log l
         LEFT JOIN tbl_admin a ON a.id = l.admin_id
        WHERE l.user_id = ?
        ORDER BY l.id DESC
        LIMIT 100`,
      [userId]
    );
    return rows;
  }

  // Joins, warnings, warning removals, promotions and demotions of all members, newest first.
  async listLog({ action, search, from, to, page, limit }) {
    const where = ["l.action IN ('joined','warn','unwarn','promote','demote')"];
    const params = [];
    if (action) {
      where.push("l.action = ?");
      params.push(action);
    }
    if (search) {
      const like = `%${search}%`;
      where.push("(r.phone LIKE ? OR CONCAT(r.first_name, ' ', r.last_name) LIKE ? OR CAST(l.user_id AS CHAR) = ?)");
      params.push(like, like, search);
    }
    if (from) {
      where.push("l.created_at >= ?");
      params.push(`${from} 00:00:00`);
    }
    if (to) {
      where.push("l.created_at < DATE_ADD(?, INTERVAL 1 DAY)");
      params.push(to);
    }
    const whereSql = `WHERE ${where.join(" AND ")}`;
    const joins = "LEFT JOIN tbl_registration r ON r.id = l.user_id LEFT JOIN tbl_admin a ON a.id = l.admin_id";
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM tbl_premium_level_log l ${joins} ${whereSql}`, params);
    const [rows] = await pool.query(
      `SELECT l.id, l.user_id, TRIM(CONCAT(COALESCE(r.first_name, ''), ' ', COALESCE(r.last_name, ''))) AS name, r.phone,
              l.action, l.from_level, l.to_level, l.month, l.deposit_total, l.bet_total, l.deposit_target, l.bet_target,
              COALESCE(TRIM(a.user_name), l.admin_name) AS admin_name, l.note, l.created_at
         FROM tbl_premium_level_log l ${joins}
         ${whereSql}
        ORDER BY l.id DESC
        LIMIT ? OFFSET ?`,
      [...params, Number(limit), (Number(page) - 1) * Number(limit)]
    );
    return { rows, total: Number(total) || 0 };
  }

  getConnection() {
    return pool.getConnection();
  }
}

module.exports = new PremiumLevelModel();
