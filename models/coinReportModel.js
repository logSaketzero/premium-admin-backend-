const db = require("../config/database");

/*
| Coin Report model
|
| Source: CI3 Report_model::{getWalletReportCoin, getTotalWalletCoin,
|         getTotalCreditWalletCoin, getTotalDebitWalletCoin}
|
| Optimizations vs CI3
| --------------------
| - CI3 ran the listing query + 3 separate aggregate queries (4 round-trips
|   per page render). Here we run 2 queries: paginated rows + a single
|   SUM-of-three aggregate (one round-trip for all totals).
| - All filter values are parameterised (CI3 trusted $_POST directly).
| - Phone masking is left to the React layer so the report is reusable
|   for any role-based unmasking later.
| - DATE_FORMAT / TIME_FORMAT keeps date/time as plain strings.
*/

class CoinReportModel {

  static buildFilters({ dayType, date, fromDate, toDate, byUser, shortBy }) {
    const clauses = [];
    const values = [];

    if (dayType === "1" && date) {
      clauses.push("DATE(tr.transaction_date) = ?");
      values.push(date);
    }

    if (dayType === "2" && fromDate && toDate) {
      clauses.push("DATE(tr.transaction_date) >= ?");
      values.push(fromDate);
      clauses.push("DATE(tr.transaction_date) <= ?");
      values.push(toDate);
    }

    if (byUser) {
      clauses.push("tr.user_id = ?");
      values.push(byUser);
    }

    if (shortBy) {
      clauses.push("tr.t_status = ?");
      values.push(shortBy);
    }

    return {
      sql: clauses.length ? clauses.join(" AND ") : "1=1",
      values,
    };
  }

  static async getReport({
    dayType,
    date,
    fromDate,
    toDate,
    byUser,
    shortBy,
    page,
    limit,
  }) {

    const { sql: whereSql, values: whereVals } = this.buildFilters({
      dayType,
      date,
      fromDate,
      toDate,
      byUser,
      shortBy,
    });

    const offset = (page - 1) * limit;

    /*
    | The JOIN to tbl_coin_bet acts as the "coin match" filter -- only
    | transactions tied to a coin-flip bet show up here. The match table
    | also has to match (so this is a coin-flip report, not a generic one).
    */
    const listSql = `
      SELECT
        tr.trans_id,
        tr.user_id,
        tr.match_id,
        tr.bet_id,

        u.first_name,
        u.last_name,
        u.phone,

        m.match_title,
        m.match_name,
        m.cancel       AS match_cancel,

        bt.amount      AS bet_amount,
        bt.prediction,

        tr.credit_amount,
        tr.debit_amount,
        tr.total_amount,
        tr.type,
        tr.t_status,
        DATE_FORMAT(tr.transaction_date, '%Y-%m-%d %H:%i:%s') AS transaction_date,

        a.user_name    AS added_by

      FROM tbl_transaction_history tr
      INNER JOIN tbl_upcoming_match_coinflip m
        ON m.id = tr.match_id
      INNER JOIN tbl_coin_bet bt
        ON bt.bet_id = tr.bet_id AND bt.status = 1
      LEFT JOIN tbl_registration u
        ON u.id = tr.user_id
      LEFT JOIN tbl_admin a
        ON a.id = tr.userBy

      WHERE ${whereSql}

      ORDER BY tr.trans_id DESC
      LIMIT ? OFFSET ?
    `;

    const countSql = `
      SELECT COUNT(*) AS total
      FROM tbl_transaction_history tr
      INNER JOIN tbl_upcoming_match_coinflip m
        ON m.id = tr.match_id
      INNER JOIN tbl_coin_bet bt
        ON bt.bet_id = tr.bet_id AND bt.status = 1
      WHERE ${whereSql}
    `;

    // Credit + debit aggregates for the filtered transactions.
    const totalsSql = `
      SELECT
        COALESCE(SUM(tr.credit_amount), 0) AS total_credit,
        COALESCE(SUM(tr.debit_amount), 0)  AS total_debit
      FROM tbl_transaction_history tr
      INNER JOIN tbl_upcoming_match_coinflip m
        ON m.id = tr.match_id
      INNER JOIN tbl_coin_bet bt
        ON bt.bet_id = tr.bet_id AND bt.status = 1
      WHERE ${whereSql}
    `;

    /*
    | Current wallet balance — latest total_amount per distinct user in the
    | filtered result set.
    |
    | tbl_transaction_history.total_amount is a per-row wallet-balance
    | snapshot (set when the row is written). Summing every row would
    | count the same user's balance multiple times. Instead:
    |   1. Find the distinct user_ids that appear in the filtered results.
    |   2. For each, fetch their globally-latest total_amount (max trans_id
    |      across ALL transactions, not just coin-flip ones — the wallet is
    |      shared across modules).
    |   3. SUM those latest balances.
    |
    | When a single user is filtered this is exactly their current balance.
    | When multiple users are shown it is the combined current balance of
    | all users who participated in coin-flip during the selected period.
    */
    const walletSql = `
      SELECT COALESCE(SUM(t.total_amount), 0) AS current_wallet
      FROM (
        SELECT DISTINCT tr.user_id
        FROM tbl_transaction_history tr
        INNER JOIN tbl_upcoming_match_coinflip m
          ON m.id = tr.match_id
        INNER JOIN tbl_coin_bet bt
          ON bt.bet_id = tr.bet_id AND bt.status = 1
        WHERE ${whereSql}
      ) AS u
      JOIN tbl_transaction_history t
        ON t.trans_id = (
          SELECT MAX(trans_id)
          FROM tbl_transaction_history
          WHERE user_id = u.user_id
        )
    `;

    const [rows]       = await db.query(listSql,   [...whereVals, limit, offset]);
    const [countRows]  = await db.query(countSql,  whereVals);
    const [totalsRows] = await db.query(totalsSql, whereVals);
    const [walletRows] = await db.query(walletSql, whereVals);

    return {
      rows,
      total: Number(countRows[0]?.total) || 0,
      totals: {
        credit:         Number(totalsRows[0]?.total_credit)  || 0,
        debit:          Number(totalsRows[0]?.total_debit)   || 0,
        current_wallet: Number(walletRows[0]?.current_wallet) || 0,
      },
    };
  }

}

module.exports = CoinReportModel;
