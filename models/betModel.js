const pool = require("../config/database");
const { getISTTime } = require("../utils/timeHelper");
const {
  lockUser,
  getLatestWalletBalance,
} = require("./walletTransactionUtils");

class BetModel {
  async getMatchById(matchId) {
    const query = `
      SELECT
        id,
        match_name,
        team_one_name,
        team_two_name,
        match_date,
        match_time,
        win_ratio,
        status,
        cancel,
        isLive
      FROM tbl_upcoming_match
      WHERE id = ?
    `;

    const [rows] = await pool.execute(query, [matchId]);
    return rows[0] || null;
  }

  async countMatchBets(matchId) {
    const query = `
      SELECT COUNT(*) AS total
      FROM tbl_bet
      WHERE match_id = ?
    `;

    const [rows] = await pool.execute(query, [matchId]);
    return rows[0]?.total || 0;
  }

  async getMatchBets(matchId, limit, offset) {
    const query = `
      SELECT
        b.*,
        CONCAT_WS(' ', u.first_name, u.last_name) AS user_name,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        m.match_name,
        m.match_date,
        m.match_time,
        m.win_ratio,
        selected_team.team_name AS selected_team_name,
        toss_team.team_name AS toss_team_name
      FROM tbl_bet b
      LEFT JOIN tbl_registration u ON u.id = b.user_id
      LEFT JOIN tbl_upcoming_match m ON m.id = b.match_id
      LEFT JOIN tbl_team selected_team ON selected_team.id = b.team_id
      LEFT JOIN tbl_team toss_team ON toss_team.id = b.toss_id
      WHERE b.match_id = ?
      ORDER BY b.bet_id DESC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.execute(query, [matchId, limit, offset]);
    return rows;
  }

  async getTeamById(teamId) {
    const query = `
      SELECT id, team_name
      FROM tbl_team
      WHERE id = ?
    `;

    const [rows] = await pool.execute(query, [teamId]);
    return rows[0] || null;
  }

  async getTeamTotalBet(matchId, teamId) {
    const query = `
      SELECT COALESCE(SUM(amount), 0) AS total_amount
      FROM tbl_bet
      WHERE match_id = ?
        AND team_id = ?
        AND status = 1
    `;

    const [rows] = await pool.execute(query, [matchId, teamId]);
    return rows[0]?.total_amount || 0;
  }

  async cancelBet(betId, adminId) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Get Bet
    const [betRows] = await connection.execute(
      `SELECT * FROM tbl_bet WHERE bet_id = ? FOR UPDATE`,
      [betId]
    );

    if (!betRows.length) {
      throw new Error("Bet not found");
    }

    const bet = betRows[0];

    await lockUser(connection, bet.user_id);

    if (Number(bet.status) === 0) {
      throw new Error("Bet already cancelled");
    }

    // Current Wallet Amount
    const currentWallet = await getLatestWalletBalance(connection, bet.user_id);

    // Debit Amount of Bet
    const [debitRows] = await connection.execute(
      `
      SELECT debit_amount
      FROM tbl_transaction_history
      WHERE bet_id = ?
      AND type = 'Debit'
      ORDER BY trans_id DESC
      LIMIT 1
      `,
      [betId]
    );

    if (!debitRows.length) {
      throw new Error("Debit transaction not found");
    }

    const debitAmount =
      Number(debitRows[0].debit_amount);

    const updatedWallet =
      currentWallet + debitAmount;

    const cancelDate = getISTTime();

    // Insert Refund Entry
    await connection.execute(
      `
      INSERT INTO tbl_transaction_history
      (
        bet_id,
        match_id,
        user_id,
        credit_amount,
        total_amount,
        type,
        t_status,
        transaction_date,
        userBy
      )
      VALUES
      (
        ?, ?, ?, ?, ?,
        'Credit',
        'Cancel',
        ?,
        ?
      )
      `,
      [
        bet.bet_id,
        bet.match_id,
        bet.user_id,
        debitAmount,
        updatedWallet,
        cancelDate,
        adminId,
      ]
    );

    // Update Bet
    await connection.execute(
      `
      UPDATE tbl_bet
      SET
        status = 0,
        cancel_by = 'By Admin',
        cancel_date = ?
      WHERE bet_id = ?
        AND status = 1
      `,
      [cancelDate, betId]
    );

    await connection.commit();

    return {
      status: true,
      message: "Bet cancelled successfully",
    };
  } catch (error) {
    await connection.rollback();

    return {
      status: false,
      message: error.message,
    };
  } finally {
    connection.release();
  }
  }

  async getBetList(filters) {
    let query = `
      SELECT
        bt.*,
        mt.match_name,
        mt.match_date,
        mt.match_time,
        mt.win_ratio,
        tm.team_name AS team_name,
        ts.coin_type AS coin_type,
        CONCAT_WS(' ', u.first_name, u.last_name) AS user_name,
        u.first_name,
        u.last_name,
        u.phone,
        th.ref_bet_id
      FROM tbl_bet bt
      LEFT JOIN tbl_upcoming_match mt ON mt.id = bt.match_id
      LEFT JOIN tbl_team tm ON tm.id = bt.team_id
      LEFT JOIN tbl_toss_type ts ON ts.tid = bt.toss_id
      LEFT JOIN tbl_registration u ON u.id = bt.user_id
      LEFT JOIN tbl_transaction_history th ON th.match_id = bt.match_id AND th.ref_bet_id = bt.bet_id
      WHERE 1=1
    `;

    const params = [];

    if (filters.match_id) {
      query += ` AND bt.match_id = ?`;
      params.push(filters.match_id);
    }

    if (Number(filters.day_type) === 2 && filters.from_date && filters.to_date) {
      query += ` AND DATE(bt.bet_date) >= ? AND DATE(bt.bet_date) <= ?`;
      params.push(filters.from_date, filters.to_date);
    } else if (Number(filters.day_type) === 1 && filters.ddate) {
      query += ` AND DATE(bt.bet_date) >= ?`;
      params.push(filters.ddate);
    }

    query += ` ORDER BY bt.bet_id DESC`;

    const [rows] = await pool.execute(query, params);
    return rows;
  }

  async searchMatches(query) {
    const sql = `
      SELECT id, match_name
      FROM tbl_upcoming_match
      WHERE match_name LIKE ?
      ORDER BY match_name ASC
      LIMIT 10
    `;
    const [rows] = await pool.execute(sql, [`%${query}%`]);
    return rows;
  }
}

module.exports = new BetModel();
