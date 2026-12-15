const pool = require('../config/database');
const { getISTTime } = require("../utils/timeHelper");

class MatchCuttingModel {
  async searchMatches(q) {
    const [rows] = await pool.query(
      `SELECT id, match_name FROM tbl_upcoming_match
       WHERE match_name LIKE ? ORDER BY match_name ASC LIMIT 10`,
      [`%${q}%`]
    );
    return rows;
  }

  async getMatchById(matchId) {
    const [rows] = await pool.query(
      'SELECT id, match_name, balance_cut FROM tbl_upcoming_match WHERE id = ?',
      [Number(matchId)]
    );
    return rows[0] || null;
  }

  async getWinningTeam(matchId) {
    const [rows] = await pool.query(
      'SELECT team_id FROM tbl_winner WHERE match_id = ?',
      [Number(matchId)]
    );
    return rows[0]?.team_id || null;
  }

  async getMatchTransactions(matchId, fromDate, fromTime) {
    let sql = `SELECT * FROM tbl_transaction_history
               WHERE match_id = ? AND DATE(transaction_date) = ?`;
    const values = [Number(matchId), fromDate];
    if (fromTime) {
      sql += ' AND TIME(transaction_date) > ?';
      values.push(fromTime);
    }
    sql += ' ORDER BY trans_id ASC';
    const [rows] = await pool.query(sql, values);
    return rows;
  }

  async getCurrentBalance(conn, userId) {
    const [rows] = await conn.query(
      'SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1',
      [Number(userId)]
    );
    return rows.length ? Number(rows[0].total_amount) : 0;
  }

  async isCancelBetOnWinningTeam(conn, betId, userId, teamId) {
    const [rows] = await conn.query(
      'SELECT COUNT(*) AS cnt FROM tbl_bet WHERE bet_id = ? AND user_id = ? AND team_id = ?',
      [betId, Number(userId), Number(teamId)]
    );
    return Number(rows[0].cnt) > 0;
  }

  // True when this 'Cancel' ledger row is a refund the USER made himself: the ledger row carries no admin
  // (userBy 0; admin refunds, fake deposits and wallet resets write the admin's id) and the bet itself says
  // it was cancelled by the user.
  async isCancelByUser(conn, tx, betId) {
    if (Number(tx.userBy) > 0) return false;
    const [rows] = await conn.query(
      'SELECT cancel_by FROM tbl_bet WHERE bet_id = ? AND user_id = ? LIMIT 1',
      [betId, Number(tx.user_id)]
    );
    return rows.length > 0 && rows[0].cancel_by === 'By User';
  }

  async getBetReportRow(conn, matchId, teamId, userId, betId) {
    const [rows] = await conn.query(
      `SELECT r.*, b.cancel_by
       FROM tbl_report r
       LEFT JOIN tbl_bet b ON r.bet_id = b.bet_id
       WHERE r.match_id = ? AND r.team_id = ? AND r.user_id = ? AND r.bet_id = ?`,
      [Number(matchId), Number(teamId), Number(userId), betId]
    );
    return rows[0] || null;
  }

  async insertCuttingTransactions(conn, rows) {
    if (!rows.length) return;
    const placeholders = rows.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, 1)').join(', ');
    const values = rows.flatMap(r => [
      r.match_id, r.ref_bet_id, r.user_id,
      r.debit_amount, r.total_amount,
      'Debit', 'Withdrawal by Admin',
      getISTTime()
    ]);
    await conn.query(
      `INSERT INTO tbl_transaction_history
         (match_id, ref_bet_id, user_id, debit_amount, total_amount, type, t_status, transaction_date, match_cutting)
       VALUES ${placeholders}`,
      values
    );
  }

  async markMatchAsCut(conn, matchId) {
    await conn.query(
      'UPDATE tbl_upcoming_match SET balance_cut = 1 WHERE id = ?',
      [Number(matchId)]
    );
  }

  // --- Undo ---
  async getCutMatches() {
    const [rows] = await pool.query(
      'SELECT id, match_name FROM tbl_upcoming_match WHERE balance_cut = 1 ORDER BY id DESC'
    );
    return rows;
  }

  async getCuttingTransactions(conn, matchId) {
    const [rows] = await conn.query(
      `SELECT trans_id, user_id, ref_bet_id, debit_amount, transaction_date
       FROM tbl_transaction_history
       WHERE match_id = ? AND match_cutting = 1
       ORDER BY transaction_date ASC`,
      [Number(matchId)]
    );
    return rows;
  }

  async hasLaterTransaction(conn, userId, afterTransId) {
    const [rows] = await conn.query(
      `SELECT 1
         FROM tbl_transaction_history
        WHERE user_id = ?
          AND trans_id > ?
        LIMIT 1`,
      [Number(userId), Number(afterTransId)]
    );
    return rows.length > 0;
  }

  async getUserDetails(userIds) {
    if (!userIds.length) return [];
    const placeholders = userIds.map(() => '?').join(', ');
    const [rows] = await pool.query(
      `SELECT id, TRIM(CONCAT(IFNULL(first_name,''),' ',IFNULL(last_name,''))) AS name, phone
       FROM tbl_registration WHERE id IN (${placeholders})`,
      userIds
    );
    return rows;
  }

  async deleteCuttingTransactions(conn, transIds) {
    if (!transIds.length) return;
    const placeholders = transIds.map(() => '?').join(', ');
    await conn.query(
      `DELETE FROM tbl_transaction_history WHERE trans_id IN (${placeholders})`,
      transIds
    );
  }

  async insertUndoTransactions(conn, rows) {
    if (!rows.length) return;

    const placeholders = rows.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, 2)').join(', ');
    const values = rows.flatMap((r) => [
      r.match_id,
      r.ref_bet_id,
      r.user_id,
      r.credit_amount,
      r.total_amount,
      'Credit',
      'Deposit by Admin',
      getISTTime(),
    ]);

    await conn.query(
      `INSERT INTO tbl_transaction_history
         (match_id, ref_bet_id, user_id, credit_amount, total_amount, type, t_status, transaction_date, match_cutting)
       VALUES ${placeholders}`,
      values
    );
  }

  async resetMatchCut(conn, matchId) {
    await conn.query(
      'UPDATE tbl_upcoming_match SET balance_cut = 0 WHERE id = ?',
      [Number(matchId)]
    );
  }

  async logUndo(conn, matchId, allUserIds, excludedUserIds) {
    await conn.query(
      `INSERT INTO tbl_match_cutting_log (match_id, all_user_id, excluded_user_id, created_at)
       VALUES (?, ?, ?, NOW())`,
      [Number(matchId), allUserIds.join(','), excludedUserIds.join(',')]
    );
  }
}

module.exports = new MatchCuttingModel();
