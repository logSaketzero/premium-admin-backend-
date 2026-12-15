const pool = require("../config/database");
const AppError = require("../errors/AppError");
const { getISTTime } = require("../utils/timeHelper");
const moment = require("moment-timezone");

/*
| Winner List model
| Tables: tbl_winner, tbl_team, tbl_upcoming_match, tbl_admin,
|         tbl_transaction_history, tbl_registration
*/

class WinnerModel {
  buildListFilters({ search = "", match_id, day_type, ddate, from_date, to_date } = {}) {
    let whereClause = `WHERE w.archive = '0'`;
    const params = [];

    if (match_id) {
      whereClause += ` AND w.match_id = ?`;
      params.push(Number(match_id));
    }

    if (day_type === "1" && ddate) {
      whereClause += ` AND DATE(w.win_date) = DATE(?)`;
      params.push(ddate);
    } else if (day_type === "2" && from_date && to_date) {
      whereClause += ` AND DATE(w.win_date) BETWEEN DATE(?) AND DATE(?)`;
      params.push(from_date, to_date);
    }

    if (search) {
      whereClause += ` AND m.match_name LIKE ?`;
      params.push(`%${search}%`);
    }

    return { whereClause, params };
  }

  async countWinners(filters = {}) {
    const { whereClause, params } = this.buildListFilters(filters);
    const query = `
      SELECT COUNT(*) AS total
        FROM tbl_winner w
        LEFT JOIN tbl_upcoming_match m ON m.id = w.match_id
        ${whereClause}
    `;

    const [[row]] = await pool.query(query, params);
    return row?.total || 0;
  }

  async getWinners({ limit, offset, ...filters }) {
    const { whereClause, params } = this.buildListFilters(filters);
    const query = `
      SELECT
        w.wid,
        w.match_id,
        w.team_id,
        w.win_ratio,
        DATE_FORMAT(w.win_date, '%Y-%m-%d %H:%i:%s') AS win_date,
        w.userBy,
        t.team_name,
        m.match_name,
        DATE_FORMAT(m.match_date, '%Y-%m-%d') AS match_date,
        m.match_time,
        a.name AS announced_by
      FROM tbl_winner w
      LEFT JOIN tbl_upcoming_match m ON m.id = w.match_id
      LEFT JOIN tbl_team t           ON t.id = w.team_id
      LEFT JOIN tbl_admin a          ON a.id = w.userBy
      ${whereClause}
      ORDER BY w.wid DESC
      LIMIT ? OFFSET ?
    `;

    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(query, params);
    return rows;
  }

  /*
  | Winner-users
  */
  async countWinnerUsers(winId) {
    const [[row]] = await pool.execute(
      `SELECT COUNT(*) AS total
         FROM tbl_transaction_history
        WHERE win_id = ?`,
      [winId]
    );
    return row?.total || 0;
  }

  async getWinnerUsers({ winId, limit, offset }) {
    const [rows] = await pool.execute(
      `SELECT
         t.trans_id,
         t.credit_amount,
         t.user_id,
         u.first_name,
         u.last_name,
         u.email,
         u.phone
       FROM tbl_transaction_history t
       LEFT JOIN tbl_registration u ON u.id = t.user_id
       WHERE t.win_id = ?
       ORDER BY t.trans_id DESC
       LIMIT ? OFFSET ?`,
      [winId, Number(limit), Number(offset)]
    );
    return rows;
  }

  async getBetStatus() {
    const [[row]] = await pool.query(
      `SELECT on_off_value, open_time FROM tbl_bet_on_off WHERE id = 1`
    );
    return row || null;
  }

  async updateBetStatus(value) {
    await pool.query(
      `UPDATE tbl_bet_on_off SET on_off_value = ?, open_time = NOW() WHERE id = 1`,
      [value]
    );
    return this.getBetStatus();
  }

  async getMatchesForWinner() {
    const [rows] = await pool.query(
      `SELECT m.id, m.match_name
         FROM tbl_upcoming_match m
        WHERE m.isLive  = 1
          AND m.status  = 1
          AND m.cancel  = 1
          AND m.id NOT IN (SELECT match_id FROM tbl_winner)
        ORDER BY m.match_name ASC`
    );
    return rows;
  }

  /*
  | Returns both teams + match_time/win_ratio for the selected match so the
  | frontend can populate the team dropdown and show the time windows.
  |
  | Primary: JOIN tbl_team on t1.id = m.team_one_name (team_one_name stores
  | the team's integer ID in CI3, despite the misleading column name).
  | Fallback: if the JOIN returns no teams (data inconsistency), resolve teams
  | via the distinct team_ids present in tbl_bet for this match.
  */
  async getMatchTeams(matchId) {
    const [[match]] = await pool.execute(
      `SELECT m.id, m.match_name, m.match_time, m.win_ratio,
              t1.id AS team_one_id, t1.team_name AS team_one_name,
              t2.id AS team_two_id, t2.team_name AS team_two_name
         FROM tbl_upcoming_match m
         LEFT JOIN tbl_team t1
           ON (t1.id = m.team_one_name OR t1.team_name = m.team_one_name)
         LEFT JOIN tbl_team t2
           ON (t2.id = m.team_two_name OR t2.team_name = m.team_two_name)
        WHERE m.id = ?`,
      [matchId]
    );
    if (!match) return null;

    // If primary JOIN resolved both teams, attach a fallback list too (for service)
    match._betTeamsFallback = (!match.team_one_id && !match.team_two_id);
    if (match._betTeamsFallback) {
      const [betTeams] = await pool.execute(
        `SELECT DISTINCT b.team_id AS id, IFNULL(t.team_name, CONCAT('Team ', b.team_id)) AS team_name
           FROM tbl_bet b
           LEFT JOIN tbl_team t ON t.id = b.team_id
          WHERE b.match_id = ?
          LIMIT 10`,
        [matchId]
      );
      match._fallbackTeams = betTeams;
    }
    return match;
  }

  /*
  | Transaction steps:
  |   1. Guard: reject if a winner already exists for this match.
  |   2. Insert tbl_winner row.
  |   3. Fetch every active bet on the winning team.
  |   4. For each bettor, determine their win ratio by comparing bet_date
  |      against the match_time windows (time-based ratio assignment).
  |   5. Compute credit = bet_amount + (ratio% of bet_amount).
  |   6. Batch-insert tbl_transaction_history (one credit row per bet).
  |   7. Batch-update tbl_report with win_amount.
  */
  async saveWinner({ matchId, teamId }, adminId) {
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // --- 1. Duplicate guard
      const [[existing]] = await conn.query(
        `SELECT wid FROM tbl_winner WHERE match_id = ? LIMIT 1`,
        [matchId]
      );
      if (existing) {
        throw new AppError("A winner has already been declared for this match", 409);
      }

      // --- 2. Fetch match timing & ratio arrays
      const [[match]] = await conn.query(
        `SELECT DATE_FORMAT(match_date, '%Y-%m-%d') AS match_date,
                match_time, win_ratio
           FROM tbl_upcoming_match
          WHERE id = ?`,
        [matchId]
      );
      if (!match) throw new AppError("Match not found", 404);

      const matchTimes = parseJson(match.match_time, []);
      const winRatios  = parseJson(match.win_ratio,  []);
      const ratioJson  = match.win_ratio; // store the raw JSON in tbl_winner

      // --- 3. Insert tbl_winner (archive = 0 → active/visible)
      const istNow = getISTTime();
      const [winnerResult] = await conn.query(
        `INSERT INTO tbl_winner (match_id, team_id, win_ratio, userBy, win_date, archive)
         VALUES (?, ?, ?, ?, ?, '0')`,
        [matchId, teamId, ratioJson, adminId, istNow]
      );
      const winId = winnerResult.insertId;

      // --- 4. Fetch winning bets (active bets on the winning team)
      const [bets] = await conn.query(
        `SELECT bet_id, user_id, amount, bet_date,
                DATE_FORMAT(bet_date, '%Y-%m-%d %H:%i:%s') AS bet_datetime
           FROM tbl_bet
          WHERE match_id = ? AND team_id = ? AND status = 1
          ORDER BY bet_date ASC`,
        [matchId, teamId]
      );

      if (!bets.length) {
        await conn.commit();
        return { winId, betsProcessed: 0 };
      }

      // --- 5. Seed current wallet balance per user (latest trans row)
      const userIds = [...new Set(bets.map((b) => b.user_id))];
      const walletByUser = new Map();
      for (const uid of userIds) {
        const [[last]] = await conn.query(
          `SELECT total_amount
             FROM tbl_transaction_history
            WHERE user_id = ?
            ORDER BY trans_id DESC LIMIT 1`,
          [uid]
        );
        walletByUser.set(uid, Number(last?.total_amount) || 0);
      }

      // --- 6. Build credit rows
      const txRows     = [];
      const reportRows = [];

      for (const bet of bets) {
        const ratio = assignWinRatio(
          bet.bet_datetime,
          match.match_date,
          matchTimes,
          winRatios
        );
        const earning = (ratio / 100) * Number(bet.amount);
        const credit  = Number((Number(bet.amount) + earning).toFixed(2));

        const newWallet = Number((walletByUser.get(bet.user_id) + credit).toFixed(2));
        walletByUser.set(bet.user_id, newWallet);

        txRows.push([
          bet.bet_id, matchId, bet.user_id, winId,
          credit, newWallet,
          "Credit", "Win",
          adminId, istNow,
        ]);

        reportRows.push({ bet_id: bet.bet_id, win_amount: credit });
      }

      // --- 7. Batch-insert transaction history
      const txPlaceholders = txRows.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
      await conn.query(
        `INSERT INTO tbl_transaction_history
           (bet_id, match_id, user_id, win_id,
            credit_amount, total_amount,
            type, t_status, userBy, transaction_date)
         VALUES ${txPlaceholders}`,
        txRows.flat()
      );

      // --- 8. Update tbl_report win_amount per bet
      for (const r of reportRows) {
        await conn.query(
          `UPDATE tbl_report SET win_amount = ? WHERE bet_id = ?`,
          [r.win_amount, r.bet_id]
        );
      }

      await conn.commit();
      return { winId, betsProcessed: bets.length };

    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  /*
  | Archive a winner: sets archive='1' so it no longer appears in the list.
  | CI3 source: superadmin/Winner::archive
  */
  async archiveWinner(winId) {
    const [result] = await pool.execute(
      `UPDATE tbl_winner SET archive = '1' WHERE wid = ? AND archive = '0'`,
      [winId]
    );
    return result.affectedRows > 0;
  }

  /*
  | Reset a winner: reverses all winning credits then deletes the winner row.
  | CI3 source: superadmin/Winner::resetmatch
  |
  | Steps:
  |   1. Fetch winner row (match_id, team_id).
  |   2. Fetch all Credit transactions for this win_id.
  |   3. For each credited user, insert a matching Debit row.
  |   4. Delete the tbl_winner row.
  */
  async resetWinner(winId, adminId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [[winner]] = await conn.execute(
        `SELECT wid, match_id, team_id FROM tbl_winner WHERE wid = ?`,
        [winId]
      );
      if (!winner) throw new AppError("Winner not found", 404);

      // Take back only what the users still hold from this winner row (see reverseHeldPayouts).
      const usersDebited = await reverseHeldPayouts(conn, winId, winner.match_id, adminId, getISTTime());

      await conn.execute(`DELETE FROM tbl_winner WHERE wid = ?`, [winId]);

      await conn.commit();
      return { usersDebited };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  /*
  | Update winner team: debit old winners, update tbl_winner, credit new team.
  | CI3 source: superadmin/Winner::update
  |
  | Steps:
  |   1. Fetch winner row, verify new team differs from current.
  |   2. Debit all Credit transactions tied to this win_id.
  |   3. Update tbl_winner with new team_id.
  |   4. Credit all active bets on the new team.
  |   5. Update tbl_report win_amount.
  */
  async updateWinnerTeam(winId, newTeamId, adminId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const istNow = getISTTime();

      const [[winner]] = await conn.execute(
        `SELECT wid, match_id, team_id FROM tbl_winner WHERE wid = ?`,
        [winId]
      );
      if (!winner) throw new AppError("Winner not found", 404);
      if (Number(winner.team_id) === Number(newTeamId)) {
        throw new AppError("New team must be different from the current winning team", 400);
      }

      const { match_id: matchId } = winner;

      const [[match]] = await conn.query(
        `SELECT DATE_FORMAT(match_date, '%Y-%m-%d') AS match_date,
                match_time, win_ratio
           FROM tbl_upcoming_match
          WHERE id = ?`,
        [matchId]
      );
      if (!match) throw new AppError("Match not found", 404);

      const matchTimes = parseJson(match.match_time, []);
      const winRatios = parseJson(match.win_ratio, []);

      // Take back only what the users still hold from this winner row (see reverseHeldPayouts).
      await reverseHeldPayouts(conn, winId, matchId, adminId, istNow);

      // Update winner row with new team
      await conn.execute(
        `UPDATE tbl_winner SET team_id = ?, win_ratio = ?, userBy = ?, win_date = ? WHERE wid = ?`,
        [newTeamId, match.win_ratio, adminId, istNow, winId]
      );

      // Credit new team's bets
      const [bets] = await conn.query(
        `SELECT bet_id, user_id, amount,
                DATE_FORMAT(bet_date, '%Y-%m-%d %H:%i:%s') AS bet_datetime
           FROM tbl_bet
          WHERE match_id = ? AND team_id = ? AND status = 1
          ORDER BY bet_date ASC`,
        [matchId, newTeamId]
      );

      let betsProcessed = 0;
      if (bets.length > 0) {
        const userIds = [...new Set(bets.map((b) => b.user_id))];
        const walletByUser = new Map();
        for (const uid of userIds) {
          const [[last]] = await conn.query(
            `SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1`,
            [uid]
          );
          walletByUser.set(uid, Number(last?.total_amount) || 0);
        }

        const txRows = [];
        const creditByBetId = new Map();
        for (const bet of bets) {
          const ratio = assignWinRatio(
            bet.bet_datetime,
            match.match_date,
            matchTimes,
            winRatios
          );
          const earning = (ratio / 100) * Number(bet.amount);
          const credit = Number((Number(bet.amount) + earning).toFixed(2));
          const newWallet = Number(
            (walletByUser.get(bet.user_id) + credit).toFixed(2)
          );
          walletByUser.set(bet.user_id, newWallet);
          creditByBetId.set(bet.bet_id, credit);
          txRows.push([
            bet.bet_id, matchId, bet.user_id, winId,
            credit, newWallet,
            "Credit", "Win", adminId, istNow,
          ]);
        }

        const ph = txRows.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
        await conn.query(
          `INSERT INTO tbl_transaction_history
             (bet_id, match_id, user_id, win_id, credit_amount, total_amount, type, t_status, userBy, transaction_date)
           VALUES ${ph}`,
          txRows.flat()
        );

        for (const bet of bets) {
          await conn.query(
            `UPDATE tbl_report SET win_amount = ? WHERE bet_id = ?`,
            [creditByBetId.get(bet.bet_id), bet.bet_id]
          );
        }

        betsProcessed = bets.length;
      }

      await conn.commit();
      return { betsProcessed };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }
}

/*
| Take back the winner payouts that users still hold for one winner row.
|
| A winner change or reset used to take back EVERY Credit row with this win_id, including payouts that an
| earlier change had already taken back. So the second change took the first payout back a second time
| (match 41543, 4 Dec 2026: Mumbai -> Rajasthan -> Mumbai left the Mumbai bettors with nothing).
|
| Now, per user:
|   held = Credit rows of this win_id
|        - take-backs already made for this match since this win_id's first payout
|          (Debit 'Withdrawal by Admin', not a match cut, with win_id 0 as written here, or this win_id)
| and only a positive held amount is taken back, in one row per user. The take-back rows keep win_id 0, so
| they do not show in the winner's user list (getWinnerUsers lists rows by win_id).
| Returns the number of users debited.
*/
async function reverseHeldPayouts(conn, winId, matchId, adminId, istNow) {
  // Payouts of this winner row, per user (looked up by win_id, which is indexed).
  const [credited] = await conn.query(
    `SELECT user_id, SUM(credit_amount) AS credited, MIN(trans_id) AS first_id
       FROM tbl_transaction_history
      WHERE win_id = ? AND type = 'Credit'
      GROUP BY user_id`,
    [winId]
  );
  if (credited.length === 0) return 0;
  const firstId = Math.min(...credited.map((r) => Number(r.first_id)));

  // Take-backs these users already got for this match since the first payout (looked up by user_id, which is
  // indexed; the Playcode ledger has no index that starts with match_id, so a match_id lookup would scan it all).
  const [reversed] = await conn.query(
    `SELECT user_id, SUM(debit_amount) AS reversed
       FROM tbl_transaction_history
      WHERE user_id IN (?) AND match_id = ? AND type = 'Debit' AND t_status = 'Withdrawal by Admin'
        AND IFNULL(match_cutting, 0) = 0 AND (win_id = 0 OR win_id = ?) AND trans_id > ?
      GROUP BY user_id`,
    [credited.map((r) => r.user_id), matchId, winId, firstId]
  );
  const reversedByUser = new Map(reversed.map((r) => [String(r.user_id), Number(r.reversed)]));

  const toReverse = credited
    .map((r) => ({
      user_id: r.user_id,
      held: Number((Number(r.credited) - (reversedByUser.get(String(r.user_id)) || 0)).toFixed(2)),
    }))
    .filter((r) => r.held > 0);
  if (toReverse.length === 0) return 0;

  const debitRows = [];
  for (const r of toReverse) {
    const [[last]] = await conn.query(
      `SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1`,
      [r.user_id]
    );
    const debit = Number(r.held);
    const newBal = Number(((Number(last?.total_amount) || 0) - debit).toFixed(2));
    debitRows.push([
      matchId, 0, r.user_id,
      debit, newBal,
      "Debit", "Withdrawal by Admin", adminId, istNow,
    ]);
  }

  const ph = debitRows.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
  await conn.query(
    `INSERT INTO tbl_transaction_history
       (match_id, win_id, user_id, debit_amount, total_amount, type, t_status, userBy, transaction_date)
     VALUES ${ph}`,
    debitRows.flat()
  );
  return debitRows.length;
}

/*
| Time-based ratio assignment:
|   - Bet placed before matchTimes[0]          → winRatios[0]
|   - Bet placed after matchTimes[i]           → winRatios[i+1] (or last)
|
| Example: matchTimes = ["09:00","09:30"], winRatios = ["98","80"]
|   08:30 → 98,  09:15 → 80,  09:45 → 80
|
| Full database wall-clock timestamps are compared in IST so dates around
| midnight are ordered correctly. Time windows that wrap past midnight are
| treated as boundaries on the following day.
*/
function assignWinRatio(betDateTime, matchDate, matchTimes, winRatios) {
  if (!winRatios.length) return 0;

  const betAt = moment.tz(
    betDateTime,
    "YYYY-MM-DD HH:mm:ss",
    true,
    "Asia/Kolkata"
  );
  const matchDay = moment.tz(
    matchDate,
    "YYYY-MM-DD",
    true,
    "Asia/Kolkata"
  );

  if (!betAt.isValid() || !matchDay.isValid()) {
    throw new AppError("Invalid bet or match date for win-ratio calculation", 500);
  }

  let ratio = Number(winRatios[0]) || 0; // default: before first window
  let previousBoundary = null;

  for (let i = 0; i < matchTimes.length; i++) {
    const time = String(matchTimes[i]).slice(0, 5);
    const boundary = moment.tz(
      `${matchDay.format("YYYY-MM-DD")} ${time}`,
      "YYYY-MM-DD HH:mm",
      true,
      "Asia/Kolkata"
    );

    if (!boundary.isValid()) {
      throw new AppError("Invalid match time for win-ratio calculation", 500);
    }

    if (previousBoundary && boundary.isBefore(previousBoundary)) {
      boundary.add(1, "day");
    }

    if (betAt.isSameOrAfter(boundary)) {
      ratio = Number(winRatios[Math.min(i + 1, winRatios.length - 1)]) || 0;
    }

    previousBoundary = boundary;
  }

  return ratio;
}

function parseJson(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (_) {
    return fallback;
  }
}

module.exports = new WinnerModel();
