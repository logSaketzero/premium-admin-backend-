const db = require("../config/database");

/*
| - Bet totals folded into the listing query via LEFT JOIN + conditional SUM
| - Server-side pagination via LIMIT/OFFSET + a COUNT(*) for total.
| - All filter values are parameterised (no SQL injection vector).
*/

class CoinFlipPastMatchesModel {

  static buildFilters({ dayType, date, fromTime, toTime, fromDate, toDate }) {
    const clauses = ["m.status = 2"];
    const values = [];

    if (dayType === "1" && date && fromTime && toTime) {
      // Sargable range on match_date — avoids DATE() wrapping so an index can be used.
      clauses.push("m.match_date >= ? AND m.match_date < DATE_ADD(?, INTERVAL 1 DAY)");
      values.push(date, date);
      clauses.push("TIME(m.match_time) >= ?");
      values.push(fromTime);
      clauses.push("TIME(m.match_time) <= ?");
      values.push(toTime);
    }

    if (dayType === "2" && fromDate && toDate) {
      // DATE_ADD ensures all matches on toDate are included regardless of time component.
      clauses.push("m.match_date >= ? AND m.match_date < DATE_ADD(?, INTERVAL 1 DAY)");
      values.push(fromDate, toDate);
    }

    return { sql: clauses.join(" AND "), values };
  }

  static async getPastMatches({
    dayType,
    date,
    fromTime,
    toTime,
    fromDate,
    toDate,
    page,
    limit,
  }) {
    // Ensure numeric types — Joi converts query strings but guard here too.
    const pg  = Math.max(1, Number.parseInt(page,  10) || 1);
    const lmt = Math.max(1, Number.parseInt(limit, 10) || 10);
    const offset = (pg - 1) * lmt;

    const { sql: whereSql, values: whereVals } = this.buildFilters({
      dayType, date, fromTime, toTime, fromDate, toDate,
    });

    /*
    | WHY 3 steps instead of one big JOIN + GROUP BY + LIMIT?
    |
    | Coin flip runs every 30 s → ~2 880 matches/day.  A 30-day range = ~86 400
    | rows.  MySQL must aggregate ALL of them (JOIN tbl_coin_bet → GROUP BY)
    | before it can apply LIMIT.  That GROUP BY on 86 400 × N bets is what
    | causes the timeout.
    |
    | Fix: paginate cheaply on the match table alone (step 2), then aggregate
    | only those 10 IDs (step 3). COUNT stays on the tiny match table (step 1).
    */

    // Step 1 — count on match table only (no JOIN, extremely cheap).
    const countSql = `
      SELECT COUNT(*) AS total
      FROM tbl_upcoming_match_coinflip m
      WHERE ${whereSql}
    `;
    const [[countRow]] = await db.query(countSql, whereVals);
    const total = Number(countRow?.total) || 0;

    if (total === 0) return { rows: [], total: 0 };

    // Step 2 — get the page of IDs (no JOIN, no aggregation, one index scan).
    const idSql = `
      SELECT m.id
      FROM tbl_upcoming_match_coinflip m
      WHERE ${whereSql}
      ORDER BY m.id DESC
      LIMIT ? OFFSET ?
    `;
    const [idRows] = await db.query(idSql, [...whereVals, lmt, offset]);
    const ids = idRows.map((r) => r.id);
    if (!ids.length) return { rows: [], total };

    // Step 3 — aggregate ONLY those 10 rows (≤ 10 × max_bets_per_match).
    const listSql = `
      SELECT
        m.id,
        m.userBy,
        a.user_name AS added_by,

        DATE_FORMAT(m.match_date, '%Y-%m-%d') AS match_date,
        TIME_FORMAT(m.match_time, '%H:%i:%s') AS match_time,
        m.win_ratio,
        m.\`repeat\`,
        m.\`copyof\`,
        m.cancel,
        m.isLive,
        m.final_result,
        m.result,

        COALESCE(SUM(CASE WHEN b.prediction = 'Head' THEN b.amount END), 0) AS head_amount,
        COALESCE(SUM(CASE WHEN b.prediction = 'Tail' THEN b.amount END), 0) AS tail_amount,
        COUNT(b.bet_id) AS total_bets

      FROM tbl_upcoming_match_coinflip m
      LEFT JOIN tbl_admin a    ON a.id    = m.userBy
      LEFT JOIN tbl_coin_bet b ON b.match_id = m.id

      WHERE m.id IN (?)

      GROUP BY m.id
      ORDER BY m.id DESC
    `;
    const [rows] = await db.query(listSql, [ids]);

    return { rows, total };
  }

  /*
  | Returns winners of a past match (users who bet on final_result).
  */
  static async getWinners(matchId) {
    const [rows] = await db.query(
      `SELECT
         b.bet_id,
         b.amount,
         b.prediction,
         u.first_name,
         u.last_name,
         u.phone,
         u.email
       FROM tbl_upcoming_match_coinflip m
       INNER JOIN tbl_coin_bet b
         ON b.match_id = m.id
        AND b.prediction = m.final_result
       LEFT JOIN tbl_registration u
         ON u.id = b.user_id
       WHERE m.id = ?
         AND m.final_result IS NOT NULL
         AND m.final_result <> ''
       ORDER BY b.bet_id DESC
       LIMIT 500`,
      [matchId]
    );

    return rows;
  }
}

module.exports = CoinFlipPastMatchesModel;
