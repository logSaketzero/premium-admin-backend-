const encryptMatchId = require("../utils/encryptMatchId");
const pool = require("../config/database");
const { getISTTime, istNow } = require("../utils/timeHelper");
const {
  lockUsers,
  getLatestWalletBalance,
} = require("./walletTransactionUtils");

const toNumber = (value) => Number(value || 0);

// Today's date in IST (the DB server's own clock is not IST), used to decide
// which disabled matches are still in the future.
const todayIST = () => istNow().format("YYYY-MM-DD");

class ManageMatchModel {
  async countUpcomingMatches() {
    // Enabled matches (status 1) are listed regardless of date. Disabled
    // matches (status 0) are listed for today and every future date, so the
    // whole upcoming schedule is visible whether or not a match has been
    // enabled yet; disabled matches from past dates stay out of the list.
    const query = `
      SELECT COUNT(*) AS total
      FROM tbl_upcoming_match
      WHERE cancel = 1
        AND (
          status = 1
          OR (status = 0 AND match_date >= ?)
        )
    `;

    const [rows] = await pool.execute(query, [todayIST()]);
    return rows[0]?.total || 0;
  }

  // async getUpcomingMatches(limit, offset) {
  // const query = `
  //   SELECT
  //     m.id,
  //     m.match_name,

  //     -- Team Names (instead of IDs)
  //     t1.team_name AS team_one_name,
  //     t2.team_name AS team_two_name,

  //     m.match_date,
  //     m.match_time,
  //     m.win_ratio,
  //     m.status,
  //     m.isLive,
  //     -- Admin Name
  //     a.name AS added_by,
  //     m.modified

  //   FROM tbl_upcoming_match m
  //   -- Admin Join
  //   LEFT JOIN tbl_admin a ON a.id = m.userBy
  //   -- Join for Team One
  //   LEFT JOIN tbl_team t1 ON t1.id = m.team_one_name
  //   -- Join for Team Two
  //   LEFT JOIN tbl_team t2 ON t2.id = m.team_two_name

  //   WHERE m.status != 2
  //     AND m.cancel = 1

  //   ORDER BY m.id DESC
  //   LIMIT ? OFFSET ?
  // `;

  // const [rows] = await pool.execute(query, [limit, offset]);
  // return rows;
  // }

  async getUpcomingMatches({
  limit,
  offset,
  search = "",
  status = "",
}) {

  let query = `
    SELECT
      m.id,
      m.match_name,

      -- Team Names
      t1.team_name AS team_one_name,
      t2.team_name AS team_two_name,
      m.team_one_name AS team_one_id,
      m.team_two_name AS team_two_id,

      m.match_date,
      m.match_time,
      m.win_ratio,
      m.match_title,
      m.match_address,
      m.max_bet,
      m.status,
      m.isLive,

      -- Use the sync map too, because legacy synced rows may not have the
      -- denormalized playcode_match_id value populated.
      CASE
        WHEN m.playcode_match_id IS NOT NULL
          OR EXISTS (
            SELECT 1
            FROM tbl_playcode_sync_map sync_map
            WHERE sync_map.entity_type = 'match'
              AND sync_map.gaming_helper_id = m.id
          ) THEN 'Playcode'
        ELSE COALESCE(a.name, 'Unknown')
      END AS added_by,

      m.modified,

      (SELECT COUNT(*) > 0 FROM tbl_bet WHERE match_id = m.id AND status = 1) AS has_active_bets

    FROM tbl_upcoming_match m

    LEFT JOIN tbl_admin a
      ON a.id = m.userBy

    LEFT JOIN tbl_team t1
      ON t1.id = m.team_one_name

    LEFT JOIN tbl_team t2
      ON t2.id = m.team_two_name

    -- Enabled matches (status 1) show regardless of date. Disabled
    -- matches (status 0) show for today and every future date, so the
    -- whole upcoming schedule is visible whether or not a match has been
    -- enabled yet; disabled matches from past dates stay out.
    WHERE m.cancel = 1
      AND (
        m.status = 1
        OR (m.status = 0 AND m.match_date >= ?)
      )
  `;

  const params = [todayIST()];

  // Search Filter
  if (search) {

    query += `
      AND (
        m.match_name LIKE ?
        OR t1.team_name LIKE ?
        OR t2.team_name LIKE ?
      )
    `;

    params.push(
      `%${search}%`,
      `%${search}%`,
      `%${search}%`
    );
  }

  // Status Filter
  if (status) {

    const statusArray = Array.isArray(status)
      ? status
      : status.split(',');

    query += `
      AND m.status IN (${statusArray
        .map(() => '?')
        .join(',')})
    `;

    params.push(...statusArray);
  }

  query += `
    ORDER BY m.id DESC
    LIMIT ? OFFSET ?
  `;

  params.push(Number(limit), Number(offset));

  const [rows] = await pool.execute(query, params);

  return rows;
  }

  async getById(id) {
    const [rows] = await pool.execute(
      `SELECT id, status 
       FROM tbl_upcoming_match 
       WHERE id = ? 
       LIMIT 1`,
      [id]
    );

    return rows[0];
  }

  // 🔹 Update status (NEW)
  async updateStatus(id, status) {
    const [result] = await pool.execute(
      `UPDATE tbl_upcoming_match
       SET status = ?, modified = ?
       WHERE id = ?`,
      [status, getISTTime(), id]
    );

    return result;
  }

  async getById(id) {
  const [rows] = await pool.execute(
    `SELECT id, status, isLive 
     FROM tbl_upcoming_match 
     WHERE id = ? 
     LIMIT 1`,
    [id]
  );

  return rows[0];
}
async updateLiveStatus(id, isLive) {
  const [result] = await pool.execute(
    `UPDATE tbl_upcoming_match
     SET isLive = ?, modified = ?
     WHERE id = ?`,
    [isLive, getISTTime(), id]
  );

  return result;
}

  // Get match + team details
  async getMatchDetails(matchId) {
    const query = `
      SELECT 
        m.match_name,
        m.match_address AS venue,   
        m.match_date,
        m.match_time,

        t1.id AS team_one_id,
        t1.team_name AS team_one_name,
        t1.team_logo AS team_one_logo,

        t2.id AS team_two_id,
        t2.team_name AS team_two_name,
        t2.team_logo AS team_two_logo

      FROM tbl_upcoming_match m
      LEFT JOIN tbl_team t1 ON t1.id = m.team_one_name
      LEFT JOIN tbl_team t2 ON t2.id = m.team_two_name

      WHERE m.id = ?
    `;

    const [rows] = await pool.execute(query, [matchId]);
    return rows[0];
  }

  // Fetch single match details by match ID
    async getMatchById(id) {

      // Query to get basic match information (match_name is used by the
      // notify-user pipeline to render the cancelled-match toast text).
      const query = `
        SELECT id, match_name, cancel, status
        FROM tbl_upcoming_match
        WHERE id = ?
      `;

      // Execute query with match id parameter
      const [rows] = await pool.execute(query, [id]);


      // Return first match object if found
      // Otherwise return null
      return rows[0] || null;
    }

  // Check whether winner already exists for this match
    async winnerExists(matchId) {

      // Query checks if any winner record exists
      // SELECT 1 is used for optimization because
      // we only need existence check, not full row data
      const query = `
        SELECT 1
        FROM tbl_winner
        WHERE match_id = ?
        LIMIT 1
      `;

      // Execute query with match id
      const [rows] = await pool.execute(query, [matchId]);

      // Returns:
      // true  -> if winner exists
      // false -> if winner does not exist
      return rows.length > 0;
    }

  // Count users per team
  async countUsersByTeam(matchId, teamId) {
    const query = `
      SELECT COUNT(*) AS total
      FROM tbl_bet
      WHERE match_id = ?
        AND team_id = ?
        AND status = 1
    `;
    const [rows] = await pool.execute(query, [matchId, teamId]);
    return rows[0].total;
  }

  // Total users
  async countTotalUsers(matchId) {
    const query = `
      SELECT COUNT(*) AS total
      FROM tbl_bet
      WHERE match_id = ?
        AND status = 1
    `;
    const [rows] = await pool.execute(query, [matchId]);
    return rows[0].total;
  }

  async addMatch(data) {
    const query = `
      INSERT INTO tbl_upcoming_match (
        match_name,
        team_one_name,
        team_two_name,
        match_date,
        match_time,
        isHomePage,
        status,
        isLive,
        match_title,
        match_address,
        win_ratio,
        max_bet,
        userBy,
        modified,
        ext_time
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      data.match_name,
      data.team_one_name,
      data.team_two_name,
      data.match_date,
      data.match_time,
      data.isHomePage,
      data.status,
      data.isLive,
      data.match_title,
      data.match_address,
      data.win_ratio,
      data.max_bet,
      data.userBy,
      getISTTime(),
      data.ext_time
    ];

    const [result] = await pool.execute(query, values);

    const encryptedId = encryptMatchId(result.insertId);
    await pool.execute(
      `UPDATE tbl_upcoming_match SET encrypted_id = ? WHERE id = ?`,
      [encryptedId, result.insertId]
    );

    return { ...result, encrypted_id: encryptedId };
  }

  async updateMatch(id, data) {
    const query = `
      UPDATE tbl_upcoming_match
      SET
        match_name = ?,
        team_one_name = ?,
        team_two_name = ?,
        match_date = ?,
        match_time = ?,
        status = COALESCE(?, status),
        isHomePage = ?,
        match_title = ?,
        match_address = ?,
        win_ratio = ?,
        max_bet = ?,
        userBy = ?,
        ext_time = ?,
        modified = ?
      WHERE id = ?
    `;

    const values = [
      data.match_name,
      data.team_one_name,
      data.team_two_name,
      data.match_date,
      data.match_time,
      data.status,
      data.isHomePage,
      data.match_title,
      data.match_address,
      data.win_ratio,
      data.max_bet,
      data.userBy,
      data.ext_time,
      getISTTime(),
      id
    ];

    const [result] = await pool.execute(query, values);
    return result;
  }

  async hasActiveBets(matchId) {
    const [rows] = await pool.execute(
      `SELECT 1 FROM tbl_bet WHERE match_id = ? AND status = 1 LIMIT 1`,
      [matchId]
    );
    return rows.length > 0;
  }

  async getMatchTeams(matchId) {
    const [rows] = await pool.execute(
      `SELECT team_one_name, team_two_name FROM tbl_upcoming_match WHERE id = ? LIMIT 1`,
      [matchId]
    );
    return rows[0] || null;
  }

  async markAsPast(id) {
    const query = `
      UPDATE tbl_upcoming_match
      SET status = 2
      WHERE id = ?
    `;

    const [result] = await pool.execute(query, [id]);
    return result;
  }

  // Returns distinct user_ids of users who currently have an active bet
  // (status = 1) on the given match. Used by the notification pipeline to
  // fanout a "match cancelled" toast to affected users right before
  // cancelMatchWithRefunds flips those bets to status = 0.
  async getActiveBetUserIds(matchId) {
    const [rows] = await pool.execute(
      `SELECT DISTINCT user_id FROM tbl_bet WHERE match_id = ? AND status = 1`,
      [matchId]
    );
    return rows.map((r) => r.user_id);
  }

  // Runs the full cancel flow in one transaction:
  // mark match cancelled, cancel active bets, and write refund histories.
    async cancelMatchWithRefunds(matchId) {
      // Required for transaction handling
      const connection = await pool.getConnection();

      try {
        // Start database transaction
        // All queries will either succeed together or rollback together
        await connection.beginTransaction();

         // Fetch all active bets for this match
        // Required before updating status = 0 because we need bet details for refunds
        const [betRows] = await connection.execute(
          `
            SELECT bet_id, user_id, wallet_amount, bonus_amount
            FROM tbl_bet
            WHERE match_id = ?
              AND status = 1
            FOR UPDATE
          `,
          [matchId]
        );

        await lockUsers(
          connection,
          [...new Set(betRows.map((bet) => bet.user_id))]
        );

        // Mark match as cancelled
        // cancel = 0 means cancelled
        await connection.execute(
          `
            UPDATE tbl_upcoming_match
            SET cancel = 0
            WHERE id = ?
          `,
          [matchId]
        );

        // Cancel all active bets for this match
        // status = 0 means cancelled
        const [cancelBetResult] = await connection.execute(
          `
            UPDATE tbl_bet
            SET cancel_by = 'By Admin',
                status = 0
            WHERE match_id = ?
              AND status = 1
          `,
          [matchId]
        );
        
        // Cache current wallet balances in memory
        // Prevents repeated DB queries for same user
        const walletCache = new Map();

      // Cache current bonus balances in memory
      const bonusCache = new Map();

      // Store wallet refund rows for bulk insert
      const walletRefundRows = [];

      // Store bonus refund rows for bulk insert
      const bonusRefundRows = [];

      const istNow = getISTTime();

      // Loop through all active bets
      for (const bet of betRows) {

        // Extract user and refund amounts
        const userId = bet.user_id;
        const walletAmount = toNumber(bet.wallet_amount);
        const bonusAmount = toNumber(bet.bonus_amount);

        // Fetch current wallet balance only once per user
        if (!walletCache.has(userId)) {
           // Calculate wallet balance from transaction history
          const [walletRows] = await connection.execute(
            `
              SELECT total_amount
              FROM tbl_transaction_history
              WHERE user_id = ?
              ORDER BY trans_id DESC
              LIMIT 1
            `,
            [userId]
          );
          // Store wallet balance in cache

          walletCache.set(userId, toNumber(walletRows[0]?.total_amount));
        }
        // Fetch current bonus balance only once per user
        if (!bonusCache.has(userId)) {
            // Calculate bonus balance from bonus history
          const [bonusRows] = await connection.execute(
            `
              SELECT total_bonus
              FROM tbl_bonus_history
              WHERE user_id = ?
              ORDER BY bonus_id DESC
              LIMIT 1
            `,
            [userId]
          );
          // Store bonus balance in cache
          bonusCache.set(userId, toNumber(bonusRows[0]?.total_bonus));
        }

        // If there is a wallet refund, calculate new total and prepare for bulk insert
        if (walletAmount !== 0) {
          const totalAmount = walletCache.get(userId) + walletAmount;
          walletCache.set(userId, totalAmount);

          walletRefundRows.push([matchId, userId, walletAmount, totalAmount, istNow]);
        }
        // If there is a bonus refund, calculate new total and prepare for bulk insert
        if (bonusAmount !== 0) {
          const totalBonus = bonusCache.get(userId) + bonusAmount;
          bonusCache.set(userId, totalBonus);

          bonusRefundRows.push([matchId, userId, bonusAmount, totalBonus, istNow]);
        }
      }
      // Perform bulk inserts for wallet refunds and bonus refunds
      if (walletRefundRows.length > 0) {
        await connection.query(
          `
            INSERT INTO tbl_transaction_history (
              match_id,
              user_id,
              credit_amount,
              total_amount,
              type,
              t_status,
              transaction_date
            ) VALUES ${walletRefundRows.map(() => "(?, ?, ?, ?, 'Credit', 'Refund', ?)").join(", ")}
          `,
          walletRefundRows.flat()
        );
      }
      // Bonus refunds
      if (bonusRefundRows.length > 0) {
        await connection.query(
          `
            INSERT INTO tbl_bonus_history (
              match_id,
              user_id,
              credit_bonus,
              total_bonus,
              bonus_type,
              bonus_status,
              created_date
            ) VALUES ${bonusRefundRows.map(() => "(?, ?, ?, ?, 'Credit', 'Refund', ?)").join(", ")}
          `,
          bonusRefundRows.flat()
        );
      }
      // If we reach this point, it means all operations were successful
      // Commit the transaction to save changes to the database 
      await connection.commit();

      // Return summary of cancelled bets and refunds processed
      return {
        cancelledBets: cancelBetResult.affectedRows,
        walletRefunds: walletRefundRows.length,
        bonusRefunds: bonusRefundRows.length
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = new ManageMatchModel();
