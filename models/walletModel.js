const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');
const { rejectPendingRequestsForFakeDeposit } = require('../utils/fakeDepositRequestRejection');
const AppError = require("../errors/AppError");

/*
| Wallet Model (Slice A: mutations)
|
| Concurrency model
| -----------------
| CI3 stores a running balance per ledger row (tbl_transaction_history.total_amount).
| Concurrent debits/credits on the same user race because each one reads the latest
| balance, computes new_balance = old +/- amount, then INSERTs. The Node port keeps
| the ledger shape (backward compat with reports / archive) but serializes per-user
| with an explicit row lock on tbl_registration:
|
|     BEGIN
|     SELECT id FROM tbl_registration WHERE id = ? FOR UPDATE   -- locks the user
|     SELECT total_amount FROM tbl_transaction_history          -- read balance
|         WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1
|     INSERT INTO tbl_transaction_history (...)                 -- write new row
|     [other module-specific writes]
|     COMMIT
|
| The lock is released on COMMIT/ROLLBACK so other writers wait their turn.
| tbl_registration.id is the PK so the lookup is O(1) on InnoDB and the FOR UPDATE
| is a row-level lock, not a table lock.
*/

const withTx = async (work) => {

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (error) {
    try {
      await conn.rollback();
    } catch (_) {
      // swallow rollback error, surface the original
    }
    throw error;
  } finally {
    conn.release();
  }
};

const lockUser = async (conn, userId) => {

  const [rows] = await conn.query(
    "SELECT id FROM tbl_registration WHERE id = ? FOR UPDATE",
    [userId]
  );

  if (!rows.length) {
    throw new AppError("User not found", 404);
  }
};

const getCurrentBalance = async (conn, userId) => {

  const [rows] = await conn.query(
    `SELECT total_amount
       FROM tbl_transaction_history
      WHERE user_id = ?
      ORDER BY trans_id DESC
      LIMIT 1`,
    [userId]
  );

  if (!rows.length) {
    return 0;
  }

  const balance = Number(rows[0].total_amount);
  return Number.isFinite(balance) ? balance : 0;
};

class WalletModel {

  /*
  | approveDeposit
  | --------------
  | Source: Wallet::save_deposit
  |
  | - Locks the pending tbl_transaction_request row (FOR UPDATE)
  | - Rejects if status='Approved' (idempotent: prevents double-credit on
  |   concurrent admin approvals; this is the TOCTOU bug in the CI3 version)
  | - Rejects duplicate transaction_no on other requests
  | - Locks the user, reads ledger balance, inserts a Credit row, marks the
  |   request Approved
  */
  async approveDeposit({
    userId,
    tranId,
    transactionNo,
    amount,
    adminId,
  }) {

    return withTx(async (conn) => {

      // 1) Lock the deposit request row to make the check-then-update atomic
      const [requestRows] = await conn.query(
        `SELECT transaction_pk, user_id, status
           FROM tbl_transaction_request
          WHERE transaction_pk = ?
          FOR UPDATE`,
        [tranId]
      );

      if (!requestRows.length) {
        throw new AppError("Deposit request not found", 404);
      }

      const request = requestRows[0];

      if (String(request.status) === "Approved") {
        throw new AppError(
          "This transaction ID is already approved by an admin.",
          409
        );
      }

      if (Number(request.user_id) !== Number(userId)) {
        throw new AppError(
          "User does not match the deposit request",
          400
        );
      }

      // 2) Duplicate transaction_no on any OTHER request
      const [dupRows] = await conn.query(
        `SELECT 1
           FROM tbl_transaction_request
          WHERE transaction_id = ?
            AND transaction_pk <> ?
          LIMIT 1`,
        [transactionNo, tranId]
      );

      if (dupRows.length) {
        throw new AppError(
          "This transaction number already exists.",
          409
        );
      }

      // 3) Lock the user row and read running balance
      await lockUser(conn, userId);
      const available = await getCurrentBalance(conn, userId);
      const newBalance = Number((available + Number(amount)).toFixed(2));

      // 4) Insert credit row
      await conn.query(
        `INSERT INTO tbl_transaction_history
           (transaction_pk, transaction_id, user_id,
            credit_amount, total_amount,
            type, t_status, transaction_date, userBy)
         VALUES (?, ?, ?, ?, ?, 'Credit', 'Deposit', ?, ?)`,
        [tranId, transactionNo, userId, amount, newBalance, getISTTime(), adminId]
      );

      // 5) Mark the request approved
      await conn.query(
        `UPDATE tbl_transaction_request
            SET userBy = ?,
                transaction_amount = ?,
                transaction_admin_id = ?,
                status = 'Approved',
                approvel_date = ?
          WHERE transaction_pk = ?`,
        [adminId, amount, transactionNo, getISTTime(), tranId]
      );

      return {
        userId,
        previousBalance: available,
        newBalance,
        creditedAmount: Number(amount),
      };
    });
  }

  /*
  | processWithdrawal
  | -----------------
  | Source: Wallet::save_withdrawal
  |
  | - Locks user, reads balance
  | - Validates balance >= withdrawalAmount (CI3 silently allows negative)
  | - Inserts a Debit row for the withdrawal
  | - If fast_withdrawal=1, inserts a second Debit row for the charge
  | - Updates tbl_withdrawal to processed state
  |
  | Note: screenshot upload happens outside the transaction (in service layer).
  | On rollback the file is orphaned -- acceptable trade-off vs. holding the
  | transaction open across slow disk I/O.
  */
  async processWithdrawal({
    userId,
    withdrawalId,
    transactionId,
    withdrawalAmount,
    chargeAmount,
    fastWithdrawal,
    screenshotName,
    adminId,
  }) {

    return withTx(async (conn) => {

      // 1) Make sure the withdrawal row exists, belongs to user, isn't already
      //    processed -- with FOR UPDATE so a concurrent admin can't race us.
      const [whRows] = await conn.query(
        `SELECT id, user_id, status
           FROM tbl_withdrawal
          WHERE id = ?
          FOR UPDATE`,
        [withdrawalId]
      );

      if (!whRows.length) {
        throw new AppError("Withdrawal request not found", 404);
      }

      const wh = whRows[0];

      if (Number(wh.user_id) !== Number(userId)) {
        throw new AppError("User does not match the withdrawal", 400);
      }

      if (String(wh.status) === "1") {
        throw new AppError(
          "This withdrawal is already processed.",
          409
        );
      }

      // 2) Lock user, read balance
      await lockUser(conn, userId);
      const available = await getCurrentBalance(conn, userId);

      const totalDebit =
        Number(withdrawalAmount) +
        (Number(fastWithdrawal) === 1 ? Number(chargeAmount) : 0);

      if (available < totalDebit) {
        throw new AppError(
          `Insufficient balance. Available ${available}, required ${totalDebit}.`,
          400
        );
      }

      const afterWithdrawal = Number(
        (available - Number(withdrawalAmount)).toFixed(2)
      );

      // 3) Update tbl_withdrawal first (status, screenshot, transactionID)
      await conn.query(
        `UPDATE tbl_withdrawal
            SET transactionID = ?,
                screen_short = ?,
                status = '1',
                admin_id = ?,
                userBy = ?,
                is_bet_allowed = 0,
                withdrawal_date = ?
          WHERE id = ?`,
        [transactionId, screenshotName, adminId, adminId, getISTTime(), withdrawalId]
      );

      // 4) Debit history row for the withdrawal amount
      await conn.query(
        `INSERT INTO tbl_transaction_history
           (transaction_id, withdrawal_id, user_id,
            debit_amount, total_amount,
            type, t_status, transaction_date, userBy)
         VALUES (?, ?, ?, ?, ?, 'Debit', 'Withdrawal', ?, ?)`,
        [
          transactionId,
          withdrawalId,
          userId,
          withdrawalAmount,
          afterWithdrawal,
          getISTTime(),
          adminId,
        ]
      );

      let finalBalance = afterWithdrawal;

      // 5) Optional charge row for fast-withdrawal
      if (Number(fastWithdrawal) === 1 && Number(chargeAmount) > 0) {

        finalBalance = Number(
          (afterWithdrawal - Number(chargeAmount)).toFixed(2)
        );

        await conn.query(
          `INSERT INTO tbl_transaction_history
             (transaction_id, withdrawal_id, user_id,
              debit_amount, total_amount,
              type, t_status, transaction_date, userBy, charge_amt_cut)
           VALUES (?, ?, ?, ?, ?, 'Debit', 'Withdrawal by Admin', ?, ?, 1)`,
          [
            transactionId,
            withdrawalId,
            userId,
            chargeAmount,
            finalBalance,
            getISTTime(),
            adminId,
          ]
        );
      }

      return {
        userId,
        withdrawalId,
        previousBalance: available,
        newBalance: finalBalance,
        debited: totalDebit,
      };
    });
  }

  /*
  | walletZero / walletZeroBlock
  | ----------------------------
  | Source: Wallet::wallet_zero, Wallet::wallet_zero_block
  |
  | Used when an admin marks a deposit as fake. The full sequence:
  |   1. Mark tbl_deposit_list.fake_deposit = 1 for the offending deposits
  |   2. Find matches the user has bet on whose winner isn't announced
  |      AND that bet was placed in the last 24h
  |   3. Refund each such bet (credit history rows, batch insert)
  |   4. Cancel those bets (tbl_bet.status = 0, cancel_by = 'By Admin')
  |   5. Zero out the remaining balance via tbl_with_dep + a Debit history row
  |   6. If block: tbl_registration.status = 0
  |   7. Cancel any pending withdrawal (latest status=0 -> status=2)
  |
  | CI3 ran all of this without a transaction. Any mid-sequence failure left
  | the user in a partial state. Here it's atomic.
  */
  async walletZero({
    userId,
    depositIds,
    block,
    adminId,
  }) {

    return withTx(async (conn) => {

      // 1) Lock user FIRST -- everything below mutates this user
      await lockUser(conn, userId);

      // 2) Mark fake deposits
      const ids = Array.isArray(depositIds) ? depositIds : [depositIds];

      if (ids.length) {
        await conn.query(
          `UPDATE tbl_deposit_list
              SET fake_deposit = 1
            WHERE user_id = ?
              AND id IN (?)`,
          [userId, ids]
        );

        await rejectPendingRequestsForFakeDeposit(conn, userId, adminId);
      }

      // 3) Open matches the user bet on (winner not declared)
      const [matchRows] = await conn.query(
        `SELECT DISTINCT match_id
           FROM tbl_bet
          WHERE user_id = ?
            AND match_id NOT IN (SELECT match_id FROM tbl_winner)`,
        [userId]
      );

      const matchIds = matchRows.map((r) => r.match_id);

      // 4) Bets eligible for refund (active + last 24h on open matches)
      let bets = [];

      if (matchIds.length) {

        const [betRows] = await conn.query(
          `SELECT bet_id, match_id, amount
             FROM tbl_bet
            WHERE user_id = ?
              AND status = 1
              AND match_id IN (?)
              AND bet_date >= (NOW() - INTERVAL 24 HOUR)`,
          [userId, matchIds]
        );

        bets = betRows;
      }

      // 5) Refund each bet -- single-row inserts because total_amount is a
      //    running balance that must reflect each prior insert. We cannot
      //    batch-insert with the same value pre-computed in JS without losing
      //    correctness if anything else writes in between, but we hold the
      //    user-row lock so it's safe to pre-compute.
      let runningBalance = await getCurrentBalance(conn, userId);

      if (bets.length) {

        const values = [];
        const placeholders = [];

        for (const bet of bets) {
          runningBalance = Number(
            (runningBalance + Number(bet.amount)).toFixed(2)
          );

          placeholders.push(
            "(?, ?, ?, ?, ?, ?, 'Credit', 'Cancel', ?)"
          );

          values.push(
            bet.bet_id,
            bet.match_id,
            userId,
            adminId,
            bet.amount,
            runningBalance,
            getISTTime()
          );
        }

        await conn.query(
          `INSERT INTO tbl_transaction_history
             (bet_id, match_id, user_id, userBy,
              credit_amount, total_amount,
              type, t_status, transaction_date)
           VALUES ${placeholders.join(", ")}`,
          values
        );

        // 6) Cancel the refunded bets
        await conn.query(
          `UPDATE tbl_bet
              SET status = 0,
                  cancel_by = 'By Admin'
            WHERE user_id = ?
              AND match_id IN (?)
              AND status = 1`,
          [userId, matchIds]
        );
      }

      // 7) Zero the wallet -- only if there's a balance to remove
      let withDepId = null;

      if (runningBalance > 0) {

        const [withDepResult] = await conn.query(
          `INSERT INTO tbl_with_dep
             (user_id, amount, trans_type, reasons, userBy, created_date)
           VALUES (?, ?, 1, 'Fake Screenshot', 0, ?)`,
          [userId, runningBalance, getISTTime()]
        );

        withDepId = withDepResult.insertId;

        await conn.query(
          `INSERT INTO tbl_transaction_history
             (d_w_id, transaction_pk, transaction_id, user_id, userBy,
              debit_amount, total_amount,
              type, t_status, transaction_date)
           VALUES (?, 0, NULL, ?, ?, ?, 0, 'Debit', 'Withdrawal by Admin', ?)`,
          [withDepId, userId, adminId, runningBalance, getISTTime()]
        );
      }

      // 8) Block flag
      if (block) {
        await conn.query(
          "UPDATE tbl_registration SET status = 0 WHERE id = ?",
          [userId]
        );
      }

      // 9) Cancel latest pending withdrawal (status=0 -> status=2)
      const [latestWh] = await conn.query(
        `SELECT id, status
           FROM tbl_withdrawal
          WHERE user_id = ?
          ORDER BY id DESC
          LIMIT 1`,
        [userId]
      );

      if (latestWh.length && String(latestWh[0].status) === "0") {

        await conn.query(
          `UPDATE tbl_withdrawal
              SET status = '2',
                  cancelBy = 'By Admin',
                  cancel_reason = 'FAKE SCREENSHOT'
            WHERE id = ?`,
          [latestWh[0].id]
        );
      }

      return {
        userId,
        block: Boolean(block),
        refundedBets: bets.length,
        zeroedAmount: runningBalance > 0 ? runningBalance : 0,
        matchIds,
      };
    });
  }

  /* =================================================================
   | SLICE B: Wallet config & dashboards
   | ================================================================= */

  /*
  | getMinWallet
  | ------------
  | Source: Wallet::min_wallet  →  Common_model::getSingleQry('tbl_bet_amount','id')
  |
  | Returns the most-recent row from tbl_bet_amount. CI3 ordered by `id DESC`
  | -- matching that here for backward compat. The table appears to have
  | exactly one config row in practice.
  */
  async getMinWallet() {
    const [rows] = await pool.query(
      `SELECT id, bet_amount, userBy
         FROM tbl_bet_amount
         ORDER BY id DESC
         LIMIT 1`
    );
    return rows[0] || null;
  }

  /*
  | updateMinWallet
  | ---------------
  | Source: Wallet::wallet_min
  |
  | CI3 required min_id from a hidden form input. Here we look up the latest
  | row server-side, so the admin can't tamper with the id. If no row exists
  | yet, INSERT one (CI3 silently failed in that case).
  */
  async updateMinWallet({ betAmount, adminId }) {

    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // SELECT … FOR UPDATE on the latest row to serialise concurrent
      // edits (CI3 had a race on multiple admins updating simultaneously).
      const [rows] = await conn.query(
        `SELECT id
           FROM tbl_bet_amount
           ORDER BY id DESC
           LIMIT 1
           FOR UPDATE`
      );

      let id;

      if (rows.length) {
        id = rows[0].id;
        await conn.query(
          `UPDATE tbl_bet_amount
              SET bet_amount = ?,
                  userBy = ?
            WHERE id = ?`,
          [betAmount, adminId, id]
        );
      } else {
        const [result] = await conn.query(
          `INSERT INTO tbl_bet_amount (bet_amount, userBy)
           VALUES (?, ?)`,
          [betAmount, adminId]
        );
        id = result.insertId;
      }

      await conn.commit();
      return { id, betAmount, adminId };

    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /*
  | getTodaysBalance
  | ----------------
  | Source: Wallet view todays_wallet_balance.php  (logic embedded in view)
  |
  | The view did:
  |   1) SELECT MAX(trans_id) AS max_id, user_id
  |        FROM tbl_transaction_history
  |       WHERE DATE(transaction_date) = $Ddate   -- SQL injection
  |       GROUP BY user_id
  |   2) For EACH user: SELECT total_amount WHERE trans_id=max_id ...
  |   3) Sum up in PHP.
  |
  | That's a classic N+1. Here it's ONE query:
  |   - parameterised date (no injection)
  |   - INNER JOIN ON max_id collapses N queries to 1
  |   - SUM happens in SQL, not PHP
  |
  | Result includes user_count so the dashboard can render
  | "X users · ₹Y total".
  */
  /* =================================================================
   | SLICE D: Live-feedback validators
   | =================================================================
   |
   | Both are read-only lookups returning a boolean. Designed to be hit
   | repeatedly from a debounced React form -- so they MUST be fast.
   | Recommended indexes:
   |   tbl_transaction_request (transaction_id)
   |   tbl_transaction_request (user_id, transaction_amount, status, modified)
   */

  /*
  | checkTransactionIdExists
  | Source: Wallet::checkTransactionID
  | Returns true if ANY OTHER tbl_transaction_request row already uses this
  | transaction_id.
  */
  async checkTransactionIdExists({ transactionId, excludeId }) {

    const [rows] = await pool.query(
      `SELECT 1
         FROM tbl_transaction_request
        WHERE transaction_id = ?
          AND transaction_pk <> ?
        LIMIT 1`,
      [transactionId, excludeId || 0]
    );

    return rows.length > 0;
  }

  /*
  | checkRecentDuplicateDeposit
  | Source: Wallet::checkAmount
  | Returns true if the same user has an Approved deposit of the same amount
  | within the last 10 minutes -- guards against accidental double-approvals.
  */
  async checkRecentDuplicateDeposit({ userId, amount }) {

    const [rows] = await pool.query(
      `SELECT 1
         FROM tbl_transaction_request
        WHERE user_id = ?
          AND transaction_amount = ?
          AND status = 'Approved'
          AND modified >= (NOW() - INTERVAL 10 MINUTE)
        LIMIT 1`,
      [userId, amount]
    );

    return rows.length > 0;
  }

  async getTodaysBalance(date) {

    const [rows] = await pool.query(
      `SELECT
          IFNULL(SUM(t1.total_amount), 0) AS total_balance,
          COUNT(*)                        AS user_count
         FROM tbl_transaction_history t1
         INNER JOIN (
           SELECT user_id, MAX(trans_id) AS max_id
             FROM tbl_transaction_history
            WHERE DATE(transaction_date) = ?
            GROUP BY user_id
         ) t2
           ON t1.trans_id = t2.max_id
          AND t1.user_id = t2.user_id`,
      [date]
    );

    return {
      date,
      totalBalance: Number(rows[0].total_balance) || 0,
      userCount: Number(rows[0].user_count) || 0,
    };
  }
}

module.exports = new WalletModel();
