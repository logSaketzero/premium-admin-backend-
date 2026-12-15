const pool = require("../config/database");

/*
| Negative Balance model
| CI3 source: superadmin/Winner::negative_balance_filter
| Tables: tbl_transaction_history, tbl_registration
|
| A user has a negative balance for a match when any of their
| tbl_transaction_history rows has total_amount < 0.
| We report the minimum (most negative) balance per user.
*/

class NegativeBalanceModel {
  // Every matching user -- the list is not paginated here; the frontend
  // paginates client-side only when there are a lot of rows.
  async list({ matchId }) {
    const [rows] = await pool.query(
      `SELECT
         th.user_id,
         th.total_amount,
         r.first_name,
         r.last_name,
         r.phone
       FROM tbl_transaction_history th
       INNER JOIN (
         SELECT user_id, MAX(trans_id) AS max_trans_id
         FROM tbl_transaction_history
         WHERE match_id = ?
           AND total_amount < 0
         GROUP BY user_id
       ) latest ON latest.max_trans_id = th.trans_id
       LEFT JOIN tbl_registration r ON r.id = th.user_id
       ORDER BY th.trans_id DESC`,
      [matchId]
    );
    return rows;
  }
}

module.exports = new NegativeBalanceModel();
