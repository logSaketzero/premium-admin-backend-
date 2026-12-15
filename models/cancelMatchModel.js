const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');
const AppError = require("../errors/AppError");

/*
| Cancel Matches model
|
| Source: CI3 Upcoming_match::cancelmatchlist + parchive + cancelMatchUndo
| Tables: tbl_upcoming_match, tbl_bet, tbl_registration,
|         tbl_transaction_history, tbl_bonus_history
|
| Notes on the CI3 cancel semantics
| ---------------------------------
| In tbl_upcoming_match, `cancel` is inverted: cancel = 1 means ACTIVE,
| cancel = 0 means CANCELLED. The listing therefore uses `cancel = 0`
| as its "cancelled matches" filter. Undo flips it back to 1.
*/

class CancelMatchModel {

  buildMatchFilters({ search = "" } = {}) {
    // Cancelled (cancel = 0) and not yet marked-past (status != 2).
    // CI3 shows ALL cancelled matches regardless of date — no CURDATE() filter.
    let whereClause = `
      WHERE m.cancel = 0
      AND m.status != 2
    `;
    const params = [];

    if (search) {
      // Search against the resolved team names (via JOIN aliases) and match name.
      whereClause += `
        AND (
          t1.team_name LIKE ?
          OR t2.team_name LIKE ?
          OR m.match_name LIKE ?
        )
      `;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    return { whereClause, params };
  }

  async countCancelMatches(filters = {}) {
    const { whereClause, params } = this.buildMatchFilters(filters);
    // JOIN tbl_team so the search can filter on team names (same as the list query).
    const query = `
      SELECT COUNT(*) AS total
      FROM tbl_upcoming_match m
      LEFT JOIN tbl_team t1 ON t1.id = m.team_one_name
      LEFT JOIN tbl_team t2 ON t2.id = m.team_two_name
      ${whereClause}
    `;

    const [[row]] = await pool.execute(query, params);
    return row?.total || 0;
  }

  async getCancelMatches({ limit, offset, ...filters }) {
    const { whereClause, params } = this.buildMatchFilters(filters);
    const query = `
      SELECT
        m.id,
        t1.team_name AS team_one_name,
        t2.team_name AS team_two_name,
        m.userBy,
        m.status,
        m.match_date,
        m.match_time,
        m.win_ratio,
        m.cancel,
        a.name AS added_by
      FROM tbl_upcoming_match m
      LEFT JOIN tbl_team t1 ON t1.id = m.team_one_name
      LEFT JOIN tbl_team t2 ON t2.id = m.team_two_name
      LEFT JOIN tbl_admin a ON a.id = m.userBy
      ${whereClause}
      ORDER BY m.id DESC
      LIMIT ? OFFSET ?
    `;

    params.push(Number(limit), Number(offset));

    const [rows] = await pool.execute(query, params);
    return rows;
  }

  async countCancelUsers(matchId) {
    const [[row]] = await pool.query(
      `SELECT COUNT(DISTINCT t.user_id) AS total
         FROM tbl_bet t
        WHERE t.match_id = ?`,
      [Number(matchId)]
    );
    return row?.total || 0;
  }

  async getCancelUsers({ matchId, limit, offset }) {
    const [rows] = await pool.query(
      `SELECT
         u.first_name,
         u.last_name,
         u.email,
         u.phone,
         t.match_id,
         t.user_id
       FROM tbl_bet t
       LEFT JOIN tbl_registration u ON u.id = t.user_id
       WHERE t.match_id = ?
       GROUP BY t.user_id, t.match_id, u.first_name, u.last_name, u.email, u.phone
       ORDER BY t.user_id DESC
       LIMIT ? OFFSET ?`,
      [Number(matchId), Number(limit), Number(offset)]
    );
    return rows;
  }

  /*
  | markAsPast(id)
  |
  | Source: CI3 Upcoming_match::parchive
  | Sets status = 2 only on currently-cancelled, non-past rows so a
  | double-click can't accidentally re-mark a still-active match.
  */
  async markAsPast(id) {
    const [result] = await pool.execute(
      `UPDATE tbl_upcoming_match
          SET status = 2
        WHERE id = ?
          AND cancel = 0
          AND status != 2`,
      [id]
    );
    return result.affectedRows > 0;
  }

  /*
  | undoCancel(id)
  |
  | Source: CI3 Upcoming_match::cancelMatchUndo
  |
  | Transactionally:
  |   1. Flip tbl_upcoming_match.cancel from 0 -> 1 (active)
  |   2. Find all bets that were cancelled by admin for this match
  |   3. Reactivate each bet (status=1, cancel_by=NULL, cancel_date=NULL)
  |   4. For each affected user, debit their wallet by the original
  |      wallet_amount and (if any) their bonus by the original bonus_amount
  |   5. Batch-insert the new ledger rows into tbl_transaction_history and
  |      tbl_bonus_history
  |
  | Per-user balance reads use SELECT ... FOR UPDATE to serialize against
  | concurrent wallet writers (same pattern as wallet_zero in slice A).
  */
  async undoCancel(id, adminId) {
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // --- 1. Lock & flip the match row (only if currently cancelled)
      const [matchRows] = await conn.query(
        `SELECT id, cancel, status
           FROM tbl_upcoming_match
          WHERE id = ?
          FOR UPDATE`,
        [id]
      );

      if (!matchRows.length) {
        throw new AppError("Match not found", 404);
      }

      const match = matchRows[0];
      if (Number(match.cancel) !== 0) {
        throw new AppError("Match is not in a cancelled state", 409);
      }
      if (Number(match.status) === 2) {
        throw new AppError(
          "Match has already been marked as past and cannot be undone",
          409
        );
      }

      await conn.query(
        `UPDATE tbl_upcoming_match
            SET cancel = 1
          WHERE id = ?`,
        [id]
      );

      // --- 2. Fetch bets cancelled by admin for this match
      const [bets] = await conn.query(
        `SELECT
           bet_id, user_id, amount, bonus_amount, wallet_amount,
           team_id, toss_id, bet_date
         FROM tbl_bet
         WHERE match_id = ?
           AND status = 0
           AND cancel_by = 'By Admin'`,
        [id]
      );

      if (!bets.length) {
        await conn.commit();
        return { betsRestored: 0, walletDebits: 0, bonusDebits: 0 };
      }

      // --- 3. Lock each affected user row (single FOR UPDATE batch)
      const userIds = [...new Set(bets.map((b) => b.user_id))];
      await conn.query(
        `SELECT id FROM tbl_registration WHERE id IN (?) FOR UPDATE`,
        [userIds]
      );

      // --- 4. Seed wallet + bonus balances per user (latest history row each)
      const walletByUser = new Map();
      const bonusByUser = new Map();

      for (const userId of userIds) {
        const [[wRow]] = await conn.query(
          `SELECT total_amount
             FROM tbl_transaction_history
            WHERE user_id = ?
            ORDER BY trans_id DESC
            LIMIT 1`,
          [userId]
        );
        walletByUser.set(userId, Number(wRow?.total_amount) || 0);

        const [[bRow]] = await conn.query(
          `SELECT total_bonus
             FROM tbl_bonus_history
            WHERE user_id = ?
            ORDER BY bonus_id DESC
            LIMIT 1`,
          [userId]
        );
        bonusByUser.set(userId, Number(bRow?.total_bonus) || 0);
      }

      // --- 5. Walk each bet: reactivate + queue debit rows
      const walletRows = [];
      const bonusRows = [];

      for (const bet of bets) {
        await conn.query(
          `UPDATE tbl_bet
              SET status = 1,
                  cancel_by = NULL,
                  cancel_date = NULL
            WHERE bet_id = ?`,
          [bet.bet_id]
        );

        const wAmt = Number(bet.wallet_amount) || 0;
        const bAmt = Number(bet.bonus_amount) || 0;

        if (wAmt > 0) {
          const newWallet = Number((walletByUser.get(bet.user_id) - wAmt).toFixed(2));
          walletByUser.set(bet.user_id, newWallet);

          walletRows.push([
            bet.bet_id,
            id,
            bet.user_id,
            wAmt,
            newWallet,
            "Debit",
            "Bet",
            bet.bet_date,
            adminId,
          ]);
        }

        if (bAmt > 0) {
          const newBonus = Number((bonusByUser.get(bet.user_id) - bAmt).toFixed(2));
          bonusByUser.set(bet.user_id, newBonus);

          bonusRows.push([
            bet.user_id,
            bet.bet_id,
            id,
            bAmt,
            newBonus,
            "Debit",
            "Bet",
            getISTTime(),
          ]);
        }
      }

      // --- 6. Batch INSERT ledger rows
      if (walletRows.length) {
        const placeholders = walletRows.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
        await conn.query(
          `INSERT INTO tbl_transaction_history
             (bet_id, match_id, user_id,
              debit_amount, total_amount,
              type, t_status, transaction_date, userBy)
           VALUES ${placeholders}`,
          walletRows.flat()
        );
      }

      if (bonusRows.length) {
        const placeholders = bonusRows.map(() => "(?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
        await conn.query(
          `INSERT INTO tbl_bonus_history
             (user_id, bet_id, match_id,
              debit_bonus, total_bonus,
              bonus_type, bonus_status, created_date)
           VALUES ${placeholders}`,
          bonusRows.flat()
        );
      }

      await conn.commit();

      return {
        betsRestored: bets.length,
        walletDebits: walletRows.length,
        bonusDebits: bonusRows.length,
      };

    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }
}

module.exports = new CancelMatchModel();
