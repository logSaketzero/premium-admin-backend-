// models/withdrawalReqModel.js

const db = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');
const { PAYMENT_ID_COLUMNS, realPaymentValueSql, isRealPaymentValue } = require('../utils/paymentIdentifiers');

// Payment-identifier columns checked for duplicate/shared accounts (see
// utils/paymentIdentifiers.js, which also decides which values count: a
// placeholder such as "0000000000" or "Not available" never links users). A
// single EXISTS with an OR spanning all of these columns forces MySQL to
// full-scan tbl_user_account/tbl_withdrawal for every row of the outer query
// (see migrations/20260929-withdrawal-duplicate-check-indexes.sql), so each
// column gets its own EXISTS (OR'd together -- logically identical, since
// EXISTS(A OR B) === EXISTS(A) OR EXISTS(B) here) so it can use its own index.

const buildBlockedUserExistsSql = () =>
  PAYMENT_ID_COLUMNS.map(
    (col) => `
              EXISTS (
                SELECT 1
                FROM tbl_user_account ua1
                JOIN tbl_user_account ua2 ON ua2.${col} = ua1.${col}
                WHERE ua1.user_id = w.user_id
                  AND ${realPaymentValueSql(col, `ua1.${col}`)}
                  AND ua2.user_id != w.user_id
                  AND (SELECT status FROM tbl_registration WHERE id = ua2.user_id LIMIT 1) = 0
              )`
  ).join("\n              OR");

const buildRecentWithdrawalExistsSql = () =>
  PAYMENT_ID_COLUMNS.map(
    (col) => `
              EXISTS (
                SELECT 1
                FROM tbl_user_account ua1
                JOIN tbl_withdrawal w2 ON w2.${col} = ua1.${col}
                WHERE ua1.user_id = w.user_id
                  AND ${realPaymentValueSql(col, `ua1.${col}`)}
                  AND w2.user_id != w.user_id
                  AND w2.status = '1'
                  AND w2.modified >= DATE_SUB(?, INTERVAL 24 HOUR)
              )`
  ).join("\n              OR");

class WithdrawalReqModel {
  async getAllowedBetUsers({
    limit,
    offset,
    search,
  }) {
    try {
      let whereCondition = `
        WHERE w.is_bet_allowed = 1
      `;

      const values = [];

      if (search) {
        whereCondition += `
          AND (
            u.first_name LIKE ?
            OR u.last_name LIKE ?
            OR CONCAT(
              IFNULL(u.first_name, ''),
              ' ',
              IFNULL(u.last_name, '')
            ) LIKE ?
            OR u.email LIKE ?
            OR u.phone LIKE ?
          )
        `;

        const searchValue = `%${search}%`;

        values.push(
          searchValue,
          searchValue,
          searchValue,
          searchValue,
          searchValue
        );
      }

      const listQuery = `
        SELECT
          w.id AS withdrawal_id,
          w.user_id,
          TRIM(
            CONCAT(
              IFNULL(u.first_name, ''),
              ' ',
              IFNULL(u.last_name, '')
            )
          ) AS name,
          u.email,
          u.phone,
          w.is_bet_allowed
        FROM tbl_withdrawal w
        INNER JOIN tbl_registration u
          ON u.id = w.user_id
        ${whereCondition}
        ORDER BY w.id DESC
        LIMIT ?
        OFFSET ?
      `;

      const countQuery = `
        SELECT COUNT(*) AS total
        FROM tbl_withdrawal w
        INNER JOIN tbl_registration u
          ON u.id = w.user_id
        ${whereCondition}
      `;

      const [rows] = await db.execute(
        listQuery,
        [...values, limit, offset]
      );

      const [countRows] = await db.execute(
        countQuery,
        values
      );

      return {
        rows,
        total: countRows[0].total,
      };
    } catch (error) {
      console.log("Allowed Bet Users Model Error =>", error);
      throw error;
    }
  }

  async getWithdrawalList({
    limit,
    offset,
    search,
    archive = 0,
    admin_id,
    unassignedOnly = false,
    sortColumn,
    sortDir,
  }) {
    try {
      const SORTABLE_COLUMNS = {
        withdrawal_amount: "w.withdrawal_amount",
      };
      const orderByColumn = SORTABLE_COLUMNS[sortColumn] || "w.id";
      const orderByDirection = sortDir === "asc" ? "ASC" : "DESC";

      // Base condition:
      // Show pending withdrawal requests filtered by archive status
      let whereCondition = `
        WHERE w.status = '0'
        AND w.archive = ?
      `;

      const values = [Number(archive)];

      if (unassignedOnly) {
        // A super admin picked a specific admin to assign new work TO
        // (rather than auditing that admin's existing assignments) --
        // per CI3 behavior, show records nobody is assigned to yet, plus
        // whatever is already assigned to that same admin.
        whereCondition += ` AND (w.admin_id IS NULL OR w.admin_id = 0 OR w.admin_id = ?)`;
        values.push(Number(admin_id));
      } else if (admin_id !== undefined && admin_id !== null && admin_id !== "" && admin_id !== "all") {
        whereCondition += ` AND w.admin_id = ?`;
        values.push(Number(admin_id));
      }

      // Search by:
      // User Name
      // User Phone
      // Assigned Admin Name
      // Withdrawal Amount
      if (search) {
        whereCondition += `
          AND (
            CONCAT(
              IFNULL(r.first_name, ''),
              ' ',
              IFNULL(r.last_name, '')
            ) LIKE ?
            OR r.phone LIKE ?
            OR a.user_name LIKE ?
            OR w.withdrawal_amount LIKE ?
          )
        `;

        values.push(
          `%${search}%`,
          `%${search}%`,
          `%${search}%`,
          `%${search}%`
        );
      }

      const listQuery = `
        SELECT
          -- Withdrawal Details
          w.id,
          w.user_id,
          w.withdrawal_amount,
          w.status,
          w.modified,
          w.fast_withdrawal,
          w.admin_id,
          w.highlight_row_red,
          w.archive,

          -- User Details
          CONCAT(
            IFNULL(r.first_name, ''),
            ' ',
            IFNULL(r.last_name, '')
          ) AS name,

          r.phone,
          r.highlight_row,
          r.status AS user_status,
          r.ip_status AS user_ip_status,

          -- Assigned Admin Name
          a.user_name AS assigned_to,

          -- Latest Wallet Balance
          (
            SELECT th.total_amount
            FROM tbl_transaction_history th
            WHERE th.user_id = w.user_id
            ORDER BY th.transaction_date DESC
            LIMIT 1
          ) AS wallet_balance,

          -- Duplicate payment-info flag:
          -- 2 = another user sharing the same payment info is blocked (no time window)
          -- 1 = another user made a successful withdrawal within 24h with same payment info (all active)
          -- 0 = no match
          CASE
            WHEN (${buildBlockedUserExistsSql()}
            ) THEN 2
            WHEN (${buildRecentWithdrawalExistsSql()}
            ) THEN 1
            ELSE 0
          END AS duplicate_flag

        FROM tbl_withdrawal w

        -- User Information
        LEFT JOIN tbl_registration r
          ON r.id = w.user_id

        -- Assigned Admin Information
        LEFT JOIN tbl_admin a
          ON a.id = w.admin_id

        ${whereCondition}

        ORDER BY ${orderByColumn} ${orderByDirection}

        LIMIT ?
        OFFSET ?
      `;

      // Total records count for pagination
      const countQuery = `
        SELECT COUNT(*) AS total
        FROM tbl_withdrawal w

        LEFT JOIN tbl_registration r
          ON r.id = w.user_id

        LEFT JOIN tbl_admin a
          ON a.id = w.admin_id

        ${whereCondition}
      `;


      const recentWithdrawalTime = getISTTime();
      const [rows] = await db.query(
        listQuery,
        [
          ...PAYMENT_ID_COLUMNS.map(() => recentWithdrawalTime),
          ...values,
          limit,
          offset,
        ]
      );

      const [countRows] = await db.query(
        countQuery,
        values
      );

      return {
        rows,
        total: countRows[0].total,
      };
    } catch (error) {
      console.log(
        "Withdrawal Request Model Error =>",
        error
      );
      throw error;
    }
  }

  async getTransactionHistory(userId) {
    const query = `
    SELECT
      t_status,
      debit_amount,
      credit_amount,
      total_amount,
      transaction_date
    FROM tbl_transaction_history
    WHERE user_id = ?
    ORDER BY transaction_date DESC
  `;

    const [rows] = await db.query(query, [userId]);

    return rows;
  }

  async getDepositVerificationStatus(userId) {
    // Latest withdrawal date
    const [withdrawalRows] = await db.query(
      `
    SELECT withdrawal_date
    FROM tbl_withdrawal
    WHERE user_id = ?
      AND withdrawal_date IS NOT NULL
    ORDER BY id DESC
    LIMIT 1
    `,
      [userId]
    );

    let depositQuery = `
    SELECT verified
    FROM tbl_deposit_list
    WHERE fake_deposit = 0
      AND user_id = ?
  `;

    const params = [userId];

    if (withdrawalRows.length > 0) {
      depositQuery += `
      AND approved_date >= ?
    `;

      params.push(
        withdrawalRows[0].withdrawal_date
      );
    }

    const [deposits] = await db.query(
      depositQuery,
      params
    );

    let verified = 1;

    for (const deposit of deposits) {
      if (Number(deposit.verified) === 0) {
        verified = 0;
        break;
      }
    }

    return verified;
  }

  async getWithdrawalInfo(id) {
    try {
      const query = `
        SELECT
          tbl_withdrawal.id,
          tbl_withdrawal.user_id,
          tbl_withdrawal.holder_name,
          tbl_withdrawal.phone_pay,
          tbl_withdrawal.bank_name,
          tbl_withdrawal.account_number,
          tbl_withdrawal.ifsc,
          tbl_withdrawal.withdrawal_amount,
          tbl_withdrawal.status,
          tbl_withdrawal.withdrawal_date,

          tbl_registration.first_name,
          tbl_registration.last_name,
          tbl_registration.phone

        FROM tbl_withdrawal

        LEFT JOIN tbl_registration
        ON tbl_registration.id = tbl_withdrawal.user_id

        WHERE tbl_withdrawal.id = ?
      `;

      const [rows] = await db.query(query, [id]);

      return rows[0];
    } catch (error) {
      console.log("Withdrawal Info Model Error =>", error);
      throw error;
    }
  }

  async getWithdrawalById(id) {
    try {
      const query = `
        SELECT
          id,
          user_id,
          withdrawal_amount,
          status,
          archive
        FROM tbl_withdrawal
        WHERE id = ?
      `;

      const [rows] = await db.query(query, [id]);

      return rows[0];
    } catch (error) {
      console.log("Get Withdrawal By ID Error =>", error);
      throw error;
    }
  }

  // `adminId` (the admin pressing Cancel) goes into userBy and the time into modified: the Cancelled
  // Withdrawal Report shows who cancelled and on which date, and neither was recorded before.
  // `screenShort` is the optional image the admin attached; it goes into screen_short, the column the user's
  // Withdrawal Status page already shows in its Screenshort column. Without one the column is left as it is.
  async cancelWithdrawalRequest({
    id,
    reason,
    adminId = null,
    screenShort = null,
  }) {
    try {
      const query = `
        UPDATE tbl_withdrawal
        SET
          status = '2',
          cancel_reason = ?,
          cancelBy = 'By Admin',
          is_bet_allowed = 0,
          userBy = COALESCE(?, userBy),
          screen_short = COALESCE(?, screen_short),
          modified = ?
        WHERE id = ?
      `;

      await db.query(query, [reason, adminId, screenShort, getISTTime(), id]);

      return true;
    } catch (error) {
      console.log("Cancel Withdrawal Model Error =>", error);
      throw error;
    }
  }

  async updateArchiveStatus(id, archiveStatus) {
    try {
      const query = `
        UPDATE tbl_withdrawal
        SET archive = ?
        WHERE id = ?
      `;

      await db.query(query, [archiveStatus, id]);

      return true;
    } catch (error) {
      console.log("Update Archive Status Error =>", error);
      throw error;
    }
  }
  // models/withdrawalReqModel.js

  async getTransferInfo(id) {
    try {
      const query = `
        SELECT
          w.id,
          w.user_id,
          w.holder_name,
          w.phone_pay,
          w.bank_name,
          w.account_number,
          w.ifsc,
          w.withdrawal_amount,
          w.status,
          w.withdrawal_date,
          w.fast_withdrawal,
          w.charge_percent,
          w.is_bet_allowed,
          w.upi_id,
          w.transactionID,

          r.first_name,
          r.last_name,
          r.phone,

          (
            SELECT th.total_amount
            FROM tbl_transaction_history th
            WHERE th.user_id = w.user_id
            ORDER BY th.trans_id DESC
            LIMIT 1
          ) AS wallet_balance,

          (
            SELECT notes
            FROM tbl_withdrawal tw
            WHERE tw.user_id = w.user_id
              AND tw.notes IS NOT NULL
            ORDER BY tw.modified DESC
            LIMIT 1
          ) AS last_note,

          (
            SELECT deposit_screenshot
            FROM tbl_deposit_list d
            WHERE d.user_id = w.user_id
            ORDER BY d.id DESC
            LIMIT 1
          ) AS latest_deposit_image
        FROM tbl_withdrawal w

        LEFT JOIN tbl_registration r
        ON r.id = w.user_id

        WHERE w.id = ?
      `;

      const [rows] = await db.query(query, [id]);
      return rows[0];
    } catch (error) {
      console.log("Transfer Info Model Error =>", error);
      throw error;
    }
  }

  async toggleBetAndInProcess(id, requestedBetStatus) {
    try {
      const [selectRows] = await db.query(
        `SELECT is_bet_allowed, 
        in_process FROM 
        tbl_withdrawal WHERE id = ?`,
        [id]
      );

      if (!selectRows || selectRows.length === 0) {
        return null;
      }

      const current = selectRows[0];

      // Keep the existing toggle behavior for callers that do not send a
      // desired value, while allowing the transfer dialog to set an explicit
      // allowed/blocked state without depending on stale UI state.
      const hasRequestedStatus = requestedBetStatus === 0 || requestedBetStatus === 1;
      const newBet = hasRequestedStatus
        ? requestedBetStatus
        : (Number(current.is_bet_allowed) === 1 ? 0 : 1);
      // The transfer dialog controls betting permission only. Preserve the
      // transfer-processing flag when an explicit status was requested.
      const newInProcess = hasRequestedStatus
        ? Number(current.in_process)
        : (Number(current.in_process) === 1 ? 0 : 1);

      // The user panel applies the seven-day restriction using `modified`.
      // Refresh it only when blocking so an old withdrawal row is included.
      const updateQuery = newBet === 1
        ? `UPDATE tbl_withdrawal
            SET is_bet_allowed = ?,
                in_process = ?,
                modified = ?
            WHERE id = ?`
        : `UPDATE tbl_withdrawal
            SET is_bet_allowed = ?,
                in_process = ?
            WHERE id = ?`;
      const updateParams = newBet === 1
        ? [newBet, newInProcess, getISTTime(), id]
        : [newBet, newInProcess, id];

      await db.query(updateQuery, updateParams);

      return {
        new_bet_status: newBet,
        new_in_process_status: newInProcess,
      };
    } catch (error) {
      console.log("Toggle Bet Model Error =>", error);
      throw error;
    }
  }

  async getHighlightStatus(id) {
    try {
      const query = `
      SELECT
        id,
        highlight_row_red
      FROM tbl_withdrawal
      WHERE id = ?
    `;

      const [rows] = await db.query(query, [id]);

      return rows[0];
    } catch (error) {
      console.log(
        "Get Highlight Status Error =>",
        error
      );
      throw error;
    }
  }

  async updateHighlightStatus(
    id,
    highlightRowRed
  ) {
    try {
      const query = `
      UPDATE tbl_withdrawal
      SET highlight_row_red = ?
      WHERE id = ?
    `;

      await db.query(query, [
        highlightRowRed,
        id,
      ]);

      return true;
    } catch (error) {
      console.log(
        "Update Highlight Status Error =>",
        error
      );
      throw error;
    }
  }

  async transferWithdrawal(data) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const {
        adminBy,
        chargeAmount,
        withdrawalAmount,
        transaction_id,
        withdrawal_id,
        user_id,
        fast_withdrawal,
        screenShort,
      } = data;

      // Lock the request and make sure it is still pending before any money
      // moves. Without this, two admins transferring the same request (or one
      // acting on an out-of-date list) would both debit the user's wallet, and
      // a request cancelled meanwhile could still be paid out. The row lock
      // makes the second transfer wait, then see it was already processed.
      const [lockRows] = await connection.query(
        `SELECT status FROM tbl_withdrawal WHERE id = ? FOR UPDATE`,
        [withdrawal_id]
      );
      if (lockRows.length === 0) {
        const error = new Error("Withdrawal request not found.");
        error.statusCode = 404;
        throw error;
      }
      if (String(lockRows[0].status) !== "0") {
        const outcome = String(lockRows[0].status) === "2" ? "cancelled" : "transferred";
        const error = new Error(
          `This withdrawal request has already been ${outcome}. Please refresh the page to get the latest details.`
        );
        error.statusCode = 409;
        error.errorCode = "ALREADY_PROCESSED";
        throw error;
      }

      // SAME AS PHP getUserAvailableAmount()
      const [balanceRows] = await connection.query(
        `
      SELECT total_amount
      FROM tbl_transaction_history
      WHERE user_id = ?
      ORDER BY trans_id DESC
      LIMIT 1
      `,
        [user_id]
      );

      const availableBalance =
        balanceRows.length > 0
          ? Number(balanceRows[0].total_amount)
          : 0;

      // Never pay out more than the user's real ledger balance, even if a request
      // for a larger amount somehow reached the queue.
      if (!(Number(withdrawalAmount) > 0) || availableBalance < Number(withdrawalAmount)) {
        const error = new Error(
          "User's wallet balance is lower than the withdrawal amount. This request cannot be transferred."
        );
        error.statusCode = 400;
        throw error;
      }

      const totalBalance =
        availableBalance - Number(withdrawalAmount);

      // Update tbl_withdrawal
      await connection.query(
        `
      UPDATE tbl_withdrawal
      SET
        transactionID = ?,
        screen_short = ?,
        status = '1',
        admin_id = ?,
        userBy = ?,
        is_bet_allowed = 0,
        in_process = 0,
        withdrawal_date = ?
      WHERE id = ?
      `,
        [
          transaction_id,
          screenShort,
          adminBy,
          adminBy,
          getISTTime(),
          withdrawal_id,
        ]
      );

      // First transaction
      await connection.query(
        `
      INSERT INTO tbl_transaction_history
      (
        transaction_id,
        withdrawal_id,
        user_id,
        debit_amount,
        total_amount,
        type,
        t_status,
        transaction_date,
        userBy
      )
      VALUES
      (?, ?, ?, ?, ?, 'Debit', 'Withdrawal', ?, ?)
      `,
        [
          transaction_id || null,
          withdrawal_id,
          user_id,
          withdrawalAmount,
          totalBalance,
          getISTTime(),
          adminBy,
        ]
      );

      // Fast Withdrawal
      if (Number(fast_withdrawal) === 1) {

        const [balanceRows2] = await connection.query(
          `
        SELECT total_amount
        FROM tbl_transaction_history
        WHERE user_id = ?
        ORDER BY trans_id DESC
        LIMIT 1
        `,
          [user_id]
        );

        const availableBalance2 =
          balanceRows2.length > 0
            ? Number(balanceRows2[0].total_amount)
            : 0;

        const totalBalance2 =
          availableBalance2 - Number(chargeAmount);

        await connection.query(
          `
        INSERT INTO tbl_transaction_history
        (
          transaction_id,
          withdrawal_id,
          user_id,
          debit_amount,
          total_amount,
          type,
          t_status,
          transaction_date,
          userBy,
          charge_amt_cut
        )
        VALUES
        (?, ?, ?, ?, ?, 'Debit',
         'Withdrawal by Admin',
         ?, ?, 1)
        `,
          [
            transaction_id,
            withdrawal_id,
            user_id,
            chargeAmount,
            totalBalance2,
            getISTTime(),
            adminBy,
          ]
        );
      }

      await connection.commit();

      return {
        success: true,
        message:
          "Fund Transfer successfully!",
      };

    } catch (error) {

      await connection.rollback();
      throw error;

    } finally {

      connection.release();

    }
  }

  async getArchWithReq({ limit, offset, search, admin_id, sortColumn, sortDir }) {
    return this.getWithdrawalList({ limit, offset, search, archive: 1, admin_id, sortColumn, sortDir });
  }

  async findWithdrawalById(id) {
    const query = `SELECT * FROM tbl_withdrawal WHERE id = ?`;
    const [rows] = await db.execute(query, [id]);
    return rows[0] || null;
  }

  async findAdminById(id) {
    const query = `SELECT * FROM tbl_admin WHERE id = ?`;
    const [rows] = await db.execute(query, [id]);
    return rows[0] || null;
  }

  // The three assign functions below only ever claim an UNASSIGNED record. The
  // admin_id condition makes the check and the write a single atomic statement,
  // so when two admins assign the same record at the same moment exactly one
  // of them changes the row and the other gets affectedRows = 0 (never a silent
  // overwrite of the first admin's assignment).
  async assignWithdrawal(withdrawal_id, admin_id) {
    const query = `
      UPDATE tbl_withdrawal
      SET admin_id = ?
      WHERE id = ? AND (admin_id IS NULL OR admin_id = 0)
    `;
    const [result] = await db.execute(query, [admin_id, withdrawal_id]);
    return result;
  }

  async unassignWithdrawal(withdrawal_id) {
    const query = `UPDATE tbl_withdrawal SET admin_id = NULL WHERE id = ?`;
    const [result] = await db.execute(query, [withdrawal_id]);
    return result;
  }

  // Highest withdrawal id right now. The list sends it with its rows, and Bulk Range Assign sends it
  // back so only requests that were already there when the admin's list loaded are assigned.
  async getLatestWithdrawalId() {
    const [rows] = await db.execute(`SELECT IFNULL(MAX(id), 0) AS latest_id FROM tbl_withdrawal`);
    return Number(rows[0]?.latest_id) || 0;
  }

  // maxId (optional): only requests with id <= maxId, i.e. not the ones that came in after the admin's list loaded
  async getPendingWithdrawalsInRange(minAmount, maxAmount, maxId = null) {
    const query = `
      SELECT
        w.id,
        w.user_id,
        w.withdrawal_amount,
        IFNULL(r.highlight_row, 0) AS highlight_row,
        IFNULL(th.total_amount, 0) AS wallet_amount

      FROM tbl_withdrawal w

      LEFT JOIN tbl_registration r
        ON r.id = w.user_id

      LEFT JOIN (
        SELECT t1.user_id, t1.total_amount
        FROM tbl_transaction_history t1
        INNER JOIN (
          SELECT user_id, MAX(trans_id) AS max_id
          FROM tbl_transaction_history
          GROUP BY user_id
        ) t2
          ON t1.trans_id = t2.max_id
      ) th
        ON th.user_id = w.user_id

      WHERE
        w.status = '0'
        AND w.archive = 0

        AND w.withdrawal_amount BETWEEN ? AND ?
        ${maxId ? "AND w.id <= ?" : ""}

        AND (w.admin_id IS NULL OR w.admin_id = 0)

        AND IFNULL(r.highlight_row, 0) = 0

        AND w.withdrawal_amount <= IFNULL(th.total_amount, 0)

        AND NOT EXISTS (
          SELECT 1
          FROM tbl_deposit_list d
          WHERE d.user_id = w.user_id
            AND d.fake_deposit = '0'
            AND d.verified = 0
        )

      ORDER BY w.id ASC
    `;
    const [rows] = await db.execute(query, maxId ? [minAmount, maxAmount, maxId] : [minAmount, maxAmount]);
    return rows;
  }

  async getBulkTransactionHistory(userIds) {
    if (!userIds || userIds.length === 0) return {};

    const placeholders = userIds.map(() => '?').join(',');
    const query = `
      SELECT
        trans_id,
        user_id,
        t_status,
        debit_amount,
        credit_amount,
        total_amount,
        transaction_date
      FROM tbl_transaction_history
      WHERE user_id IN (${placeholders})
      ORDER BY user_id ASC, transaction_date DESC
    `;
    const [rows] = await db.execute(query, userIds);

    // Group by user_id, limit 50 per user
    const grouped = {};
    for (const t of rows) {
      if (!grouped[t.user_id]) {
        grouped[t.user_id] = [];
      }
      if (grouped[t.user_id].length < 50) {
        grouped[t.user_id].push(t);
      }
    }
    return grouped;
  }

  // Returns how many records were actually assigned -- fewer than
  // assignments.length when another admin claimed some of them first.
  async bulkAssignWithdrawals(assignments) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      // Always lock rows in id order so two overlapping bulk assigns can't
      // deadlock on each other.
      const ordered = [...assignments].sort((a, b) => a.id - b.id);

      let assigned = 0;
      for (const { id, admin_id } of ordered) {
        const [result] = await connection.execute(
          `UPDATE tbl_withdrawal SET admin_id = ? WHERE id = ? AND (admin_id IS NULL OR admin_id = 0)`,
          [admin_id, id]
        );
        assigned += result.affectedRows;
      }

      await connection.commit();
      return assigned;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async getFullAccessAdmins() {
    const { SUPER_ADMINS } = require("../config/superAdmins");
    const superAdminIds = Array.isArray(SUPER_ADMINS) && SUPER_ADMINS.length > 0 ? SUPER_ADMINS : [0];
    const placeholders = superAdminIds.map(() => "?").join(",");

    // Only admins dedicated to withdrawal/bank processing should be
    // assignable here -- i.e. their permissions are confined to
    // withdrawal_request_* and/or the Bank Administration sub-modules
    // (bank_group_manager_*, manage_bank_details_*). An admin who also
    // holds unrelated permissions (deposits, transfers, etc.) is excluded
    // even if they happen to also have withdrawal_request_access.
    const query = `
      SELECT DISTINCT a.id, a.user_name
      FROM tbl_admin a
      INNER JOIN tbl_admin_permissions ap ON ap.admin_id = a.id
      INNER JOIN tbl_permission p ON p.id = ap.permission_id
      WHERE a.status = 1
        AND a.id NOT IN (${placeholders})
        AND TRIM(p.name) LIKE 'withdrawal_request_%'
        AND NOT EXISTS (
          SELECT 1
          FROM tbl_admin_permissions ap2
          INNER JOIN tbl_permission p2 ON p2.id = ap2.permission_id
          WHERE ap2.admin_id = a.id
            AND TRIM(p2.name) NOT LIKE 'withdrawal_request_%'
            AND TRIM(p2.name) NOT LIKE 'withdrawal_access%'
            AND TRIM(p2.name) NOT LIKE 'bank_group_manager_%'
            AND TRIM(p2.name) NOT LIKE 'manage_bank_details_%'
        )
      ORDER BY a.user_name ASC
    `;
    const [rows] = await db.query(query, superAdminIds);
    return rows;
  }

  async getWithdrawalAdminList() {
    return this.getFullAccessAdmins();
  }

  // Same "dedicated" definition as getFullAccessAdmins, for a single admin:
  // holds at least one withdrawal_request_*/bank permission and nothing
  // outside that scope. Used to decide whether a regular admin's own
  // withdrawal listing should be scoped to just their assigned records
  // (dedicated queue workers) or show everything they have listing access
  // to (admins whose withdrawal access is one part of a broader role).
  async isDedicatedWithdrawalAdmin(adminId) {
    const [rows] = await db.query(
      `
      SELECT
        SUM(
          CASE WHEN TRIM(p.name) LIKE 'withdrawal_request_%' THEN 1 ELSE 0 END
        ) AS withdrawal_perm_count,
        SUM(
          CASE
            WHEN TRIM(p.name) NOT LIKE 'withdrawal_request_%'
              AND TRIM(p.name) NOT LIKE 'withdrawal_access%'
              AND TRIM(p.name) NOT LIKE 'bank_group_manager_%'
              AND TRIM(p.name) NOT LIKE 'manage_bank_details_%'
            THEN 1 ELSE 0
          END
        ) AS outside_scope_count
      FROM tbl_admin_permissions ap
      INNER JOIN tbl_permission p ON p.id = ap.permission_id
      WHERE ap.admin_id = ?
      `,
      [adminId]
    );

    const row = rows[0] || {};
    return Number(row.withdrawal_perm_count) > 0 && Number(row.outside_scope_count) === 0;
  }

  async getDuplicateUsers(withdrawalId) {
    const [wdRows] = await db.query(
      `SELECT user_id FROM tbl_withdrawal WHERE id = ? LIMIT 1`,
      [withdrawalId]
    );

    if (!wdRows.length) return [];

    const userId = wdRows[0].user_id;

    const [userAccounts] = await db.query(
      `SELECT account_number, upi_id, phone_pay, g_pay, paytm
       FROM tbl_user_account WHERE user_id = ?`,
      [userId]
    );

    if (!userAccounts.length) return [];

    const conditions = [];
    const values = [];

    for (const acc of userAccounts) {
      const fields = { account_number: acc.account_number, upi_id: acc.upi_id, phone_pay: acc.phone_pay, g_pay: acc.g_pay, paytm: acc.paytm };
      for (const [col, val] of Object.entries(fields)) {
        if (isRealPaymentValue(col, val)) {
          conditions.push(`ua.${col} = ?`);
          values.push(val);
        }
      }
    }

    if (!conditions.length) return [];

    const [rows] = await db.query(
      `SELECT DISTINCT
         r.id AS user_id,
         TRIM(CONCAT(IFNULL(r.first_name,''), ' ', IFNULL(r.last_name,''))) AS name,
         r.phone,
         CASE WHEN r.status = 0 THEN 1 ELSE 0 END AS is_blocked
       FROM tbl_user_account ua
       JOIN tbl_registration r ON r.id = ua.user_id
       WHERE ua.user_id != ?
         AND (${conditions.join(' OR ')})
       ORDER BY r.first_name ASC`,
      [userId, ...values]
    );

    return rows;
  }

  async assignSelectedWithdrawals(withdrawal_ids, admin_id) {
    if (!Array.isArray(withdrawal_ids) || withdrawal_ids.length === 0) {
      return { affectedRows: 0 };
    }
    const placeholders = withdrawal_ids.map(() => "?").join(",");
    const query = `
      UPDATE tbl_withdrawal
      SET admin_id = ?
      WHERE id IN (${placeholders})
        AND (admin_id IS NULL OR admin_id = 0)
    `;
    const [result] = await db.execute(query, [admin_id, ...withdrawal_ids]);
    return result;
  }

  async archiveSelectedWithdrawals(withdrawal_ids) {
    if (!Array.isArray(withdrawal_ids) || withdrawal_ids.length === 0) {
      return { affectedRows: 0 };
    }
    const placeholders = withdrawal_ids.map(() => "?").join(",");
    const query = `
      UPDATE tbl_withdrawal
      SET archive = 1
      WHERE id IN (${placeholders})
    `;
    const [result] = await db.execute(query, withdrawal_ids);
    return result;
  }

  async unarchiveSelectedWithdrawals(withdrawal_ids) {
    if (!Array.isArray(withdrawal_ids) || withdrawal_ids.length === 0) {
      return { affectedRows: 0 };
    }
    const placeholders = withdrawal_ids.map(() => "?").join(",");
    const query = `
      UPDATE tbl_withdrawal
      SET archive = 0
      WHERE id IN (${placeholders})
    `;
    const [result] = await db.execute(query, withdrawal_ids);
    return result;
  }
}

module.exports = new WithdrawalReqModel();
