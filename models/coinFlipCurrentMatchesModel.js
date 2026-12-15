const db = require("../config/database");

/*
| Coin Flip — Current Matches model
|
| Source: CI3 superadmin/Coin_match.php + Coin_upcoming_model
| Table:  tbl_upcoming_match_coinflip   (PK: id)
|         tbl_coin_bet                  (PK: bet_id)
|
| Endpoint split
| --------------
| listing -> match metadata
| /:id/stats  -> live head / tail / bet count
| /:id/past-results -> last 20 past matches in the same copyof series
*/

class CoinFlipCurrentMatchesModel {

  static async getCurrentMatch() {

    // DATE_FORMAT forces match_date back to a YYYY-MM-DD string so the
    // mysql2 driver doesn't return a Date object (which JSON.stringify
    // would serialise as a UTC ISO string and shift the IST wall-clock
    // value by 5h30 when the React side renders it).
    const query = `
      SELECT
        m.id,
        m.userBy,
        m.status,
        DATE_FORMAT(m.match_date, '%Y-%m-%d') AS match_date,
        TIME_FORMAT(m.match_time, '%H:%i:%s') AS match_time,
        m.win_ratio,
        m.cancel,
        m.isLive,
        m.final_result,
        m.\`repeat\`,
        m.\`copyof\`,
        a.user_name AS added_by

      FROM tbl_upcoming_match_coinflip m

      LEFT JOIN tbl_admin a
        ON a.id = m.userBy

      WHERE
        (m.\`repeat\` > 0 AND m.\`copyof\` = 0)
        OR
        (m.status != 2 AND m.\`repeat\` = 1 AND m.\`copyof\` > 0)

      ORDER BY m.id DESC
      LIMIT 1
    `;

    const [rows] = await db.query(query);
    return rows;
  }

  /*
  | getMatchStats(matchId) -- live head / tail / bet count.
  */
  static async getMatchStats(matchId) {

    const [rows] = await db.query(
      `SELECT
         COALESCE(SUM(CASE WHEN prediction = 'Head' THEN amount END), 0) AS head_amount,
         COALESCE(SUM(CASE WHEN prediction = 'Tail' THEN amount END), 0) AS tail_amount,
         COUNT(bet_id) AS total_bets
       FROM tbl_coin_bet
       WHERE match_id = ?`,
      [matchId]
    );

    const row = rows[0] || {};
    return {
      head_amount: Number(row.head_amount) || 0,
      tail_amount: Number(row.tail_amount) || 0,
      total_bets: Number(row.total_bets) || 0,
    };
  }

  /*
  | Resolves the target match's `copyof` first, then returns up to 20 past
  | results in the same series. Single round-trip via a self-JOIN.
  */
  static async getPastResults(matchId) {

    const [rows] = await db.query(
      `SELECT
         p.id,
         DATE_FORMAT(p.match_date, '%Y-%m-%d') AS match_date,
         TIME_FORMAT(p.match_time, '%H:%i:%s') AS match_time,
         p.final_result,
         p.status
       FROM tbl_upcoming_match_coinflip current
       INNER JOIN tbl_upcoming_match_coinflip p
         ON (p.\`copyof\` = current.\`copyof\` OR p.id = current.\`copyof\`)
        AND p.status = 2
       WHERE current.id = ?
       ORDER BY p.id DESC
       LIMIT 20`,
      [matchId]
    );

    return rows;
  }

  /*
  | getMatchById -- returns the full editable row for the Edit form.
  */
  static async getMatchById(id) {

    const [rows] = await db.query(
      `SELECT
         id, userBy, status,
         DATE_FORMAT(match_date, '%Y-%m-%d') AS match_date,
         TIME_FORMAT(match_time, '%H:%i:%s') AS match_time,
         match_name, match_title, match_sub_title, match_address,
         win_ratio, result, \`repeat\`, isHomePage,
         cancel, isLive, final_result, \`copyof\`,
         DATE_FORMAT(modified, '%Y-%m-%d %H:%i:%s') AS modified
       FROM tbl_upcoming_match_coinflip
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    return rows[0] || null;
  }

  static async updateMatch(id, {
    match_title,
    match_sub_title,
    match_date,
    match_time,
    win_ratio,
    result,
    adminId,
  }) {

    const time =
      /^\d{2}:\d{2}$/.test(match_time) ? `${match_time}:00` : match_time;

    const [res] = await db.query(
      `UPDATE tbl_upcoming_match_coinflip
          SET match_title = ?,
              match_sub_title = ?,
              match_date = ?,
              match_time = ?,
              win_ratio = ?,
              result = ?,
              userBy = ?
        WHERE id = ?
          AND STR_TO_DATE(CONCAT(match_date, ' ', match_time), '%Y-%m-%d %H:%i:%s') >= NOW()`,
      [
        match_title,
        match_sub_title ?? null,
        match_date,
        time,
        win_ratio,
        result,
        adminId,
        id,
      ]
    );

    return res;
  }

  static async deleteMatch(id) {
    const [result] = await db.query(
      `DELETE FROM tbl_upcoming_match_coinflip
        WHERE id = ?`,
      [id]
    );
    return result;
  }
}

module.exports = CoinFlipCurrentMatchesModel;
