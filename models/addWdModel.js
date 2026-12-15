const pool = require('../config/database');
const AppError = require('../errors/AppError');
const { getISTTime } = require('../utils/timeHelper');

const getCurrentBalance = async (conn, userId) => {
  const [rows] = await conn.query(
    'SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1',
    [userId]
  );
  return rows.length ? Number(rows[0].total_amount) : 0;
};

// A "W&D with Screenshot" deposit is entered with only the last five digits of
// the transaction ID. Another deposit whose Transaction ID ends in the same five
// digits (the user's own full ID, or an earlier admin entry) is very likely the
// same payment, so the admin is warned before it is credited a second time (and
// may choose to carry on anyway).
// Only the Deposit List is checked: deposits the screenshot scanner rejected
// stay in the Deposit Log, and this form is exactly how those get added by hand.
// An ID that is exactly the same five digits (an earlier admin entry) is looked
// for first. It is the riskiest repeat, and the Deposit List cannot hold two
// deposits with the same ID, so if the admin still carries on, the new deposit is
// saved as "<five digits>-<n>" (see nextFreeRepeatId). Earlier repeats saved that
// way count as matches too.
const findDepositEndingWith = async (conn, lastFive) => {
  const [rows] = await conn.query(
    `SELECT deposit_id
       FROM tbl_deposit_list
      WHERE RIGHT(TRIM(deposit_id), 5) = ?
         OR TRIM(deposit_id) LIKE ?
      ORDER BY (TRIM(deposit_id) = ?) DESC, id DESC
      LIMIT 1`,
    [lastFive, `${lastFive}-%`, lastFive]
  );
  if (!rows.length) return null;
  const depositId = String(rows[0].deposit_id).trim();
  return { depositId, exact: depositId === lastFive };
};

// The Deposit List's unique key refuses a second deposit with the same ID, so a
// confirmed exact repeat is saved as "<five digits>-2", then "-3", and so on.
// The first five characters stay the digits the admin typed.
const nextFreeRepeatId = async (conn, lastFive) => {
  const [rows] = await conn.query(
    'SELECT deposit_id FROM tbl_deposit_list WHERE deposit_id LIKE ?',
    [`${lastFive}-%`]
  );
  const used = new Set(rows.map((row) => String(row.deposit_id).trim()));
  let n = 2;
  while (used.has(`${lastFive}-${n}`)) n += 1;
  return `${lastFive}-${n}`;
};

// The error sent back when the Transaction ID is already in the Deposit List.
// `errorCode` and `details` let the admin panel show a Continue / Cancel popup:
// the admin may always carry on, and `exact` / `save_as` tell the panel whether
// this is an exact repeat (the riskiest one) and which ID it would be saved as.
const duplicateTransactionError = (lastFive, { depositId, exact }, saveAs = lastFive) => {
  const error = new AppError(
    exact
      ? `Transaction ID ${lastFive} already exists in the Deposit List. Adding it again may credit the same payment twice.`
      : `A deposit whose Transaction ID ends in ${lastFive} already exists (${depositId}). Please check the Deposit List before adding it again.`,
    409
  );
  error.errorCode = 'DUPLICATE_TRANSACTION_ID';
  error.details = {
    last_five: lastFive,
    existing_transaction_id: depositId,
    can_continue: true,
    exact: Boolean(exact),
    save_as: saveAs,
  };
  return error;
};

class AddWdModel {
  _buildWhere(params) {
    let where = ' WHERE 1=1';
    const values = [];

    if (params.method) {
      where += ' AND wd.method = ?';
      values.push(Number(params.method));
    }
    if (params.user_id) {
      where += ' AND wd.user_id = ?';
      values.push(Number(params.user_id));
    }
    if (params.trans_type) {
      where += ' AND wd.trans_type = ?';
      values.push(Number(params.trans_type));
    }
    if (params.day_type === '1' && params.ddate) {
      where += ' AND DATE(wd.created_date) = ?';
      values.push(params.ddate);
    } else if (params.day_type === '2') {
      if (params.from_date) { where += ' AND DATE(wd.created_date) >= ?'; values.push(params.from_date); }
      if (params.to_date)   { where += ' AND DATE(wd.created_date) <= ?'; values.push(params.to_date); }
    }

    return { where, values };
  }

  async getList(params) {
    const page   = Math.max(1, Number(params.page  || 1));
    const limit  = Math.min(100, Number(params.limit || 10));
    const offset = (page - 1) * limit;
    const { where, values } = this._buildWhere(params);

    const [rows] = await pool.query(
      `SELECT
         wd.tid AS id, wd.method, wd.amount, wd.trans_type,
         wd.reasons, wd.created_date, wd.userBy,
         TRIM(CONCAT(IFNULL(u.first_name,''),' ',IFNULL(u.last_name,''))) AS user_name,
         u.phone,
         IFNULL(a.name, 'N/A') AS admin_name
       FROM tbl_with_dep wd
       LEFT JOIN tbl_registration u ON u.id = wd.user_id
       LEFT JOIN tbl_admin a ON a.id = wd.userBy
       ${where}
       ORDER BY wd.tid DESC
       LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    return rows;
  }

  async getCount(params) {
    const { where, values } = this._buildWhere(params);
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS total FROM tbl_with_dep wd ${where}`,
      values
    );
    return Number(rows[0]?.total || 0);
  }

  async getUserBalance(userId) {
    const [rows] = await pool.query(
      'SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1',
      [userId]
    );
    return rows.length ? Number(rows[0].total_amount) : 0;
  }

  async save({ userId, amount, transType, method, reasons, transferId, transactionId, screenshot, userBy, confirmDuplicate = false }) {
    const conn = await pool.getConnection();
    // A deposit's Transaction ID is checked against the Deposit List while
    // holding a lock named after it, so two admins entering the same five
    // digits at the same moment are handled one after the other (the second
    // then sees the first one's deposit). A match ending in the same five digits
    // is reported back for the admin to confirm (confirmDuplicate = true carries
    // on). An exact repeat is saved under the next free "<digits>-<n>" ID.
    const checksTransactionId = method === 2 && Number(transType) !== 1 && Boolean(transactionId);
    const lockName = `add_wd_txn_${transactionId}`;
    let lockHeld = false;
    // The ID the deposit is saved under in the Deposit List (the five digits the
    // admin typed, unless that exact ID is already taken and the admin carried on).
    let storedTransactionId = transactionId;
    try {
      if (checksTransactionId) {
        const [[lock]] = await conn.query('SELECT GET_LOCK(?, 5) AS got', [lockName]);
        if (!lock.got) {
          throw new AppError('Another admin is adding a deposit with this Transaction ID right now. Please try again.', 409);
        }
        lockHeld = true;

        const existing = await findDepositEndingWith(conn, transactionId);
        if (existing) {
          const saveAs = existing.exact ? await nextFreeRepeatId(conn, transactionId) : transactionId;
          if (!confirmDuplicate) {
            throw duplicateTransactionError(transactionId, existing, saveAs);
          }
          storedTransactionId = saveAs;
          console.warn(
            `Add W&D: admin ${userBy} carried on with a deposit for user ${userId} although Transaction ID ` +
            `${existing.depositId} already ${existing.exact ? 'is' : 'ends in'} ${transactionId}; saved as ${storedTransactionId}`
          );
        }
      }

      await conn.beginTransaction();

      // Lock user row to prevent concurrent balance mutations
      await conn.query('SELECT id FROM tbl_registration WHERE id = ? FOR UPDATE', [userId]);

      const currentBalance = await getCurrentBalance(conn, userId);
      const amt = Number(amount);
      const isDebit = Number(transType) === 1;
      const newBalance = Number((isDebit ? currentBalance - amt : currentBalance + amt).toFixed(2));
      const type = isDebit ? 'Debit' : 'Credit';
      const typField = isDebit ? 'debit_amount' : 'credit_amount';
      const tStatus = isDebit ? 'Withdrawal by Admin' : 'Deposit by Admin';

      // Only "Add W&D" (1) and "ID Transfer" (3) have a Reason. A leftover one sent
      // with a "W&D with Screenshot" (2) is not saved: the user API reads the reason
      // text to spot admin transfers, and a stale "TRANSFER FROM ID TO APP" made it
      // treat a plain deposit as one.
      const savedReasons = method === 1 || method === 3 ? reasons || null : null;

      // Insert into tbl_with_dep
      const [withDepResult] = await conn.query(
        `INSERT INTO tbl_with_dep (method, user_id, amount, trans_type, userBy, reasons, created_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [method, userId, amt, transType, userBy, savedReasons, getISTTime()]
      );
      const withDepId = withDepResult.insertId;

      if (method === 1) {
        await conn.query(
          `INSERT INTO tbl_transaction_history
             (d_w_id, user_id, ${typField}, total_amount, type, t_status, transaction_date, userBy)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [withDepId, userId, amt, newBalance, type, tStatus, getISTTime(), userBy]
        );
      } else if (method === 2) {
        if (!isDebit) {
          // Method 2 + Deposit. The Transaction ID is the 5 digits the admin
          // entered (validated in validators/addWdValidators.js); it shows as
          // the Transaction ID in the Deposit List and the user's Deposit
          // History. It replaces the old generated "--<row id>" value.
          const depositId = storedTransactionId;
          const [dlResult] = await conn.query(
            `INSERT INTO tbl_deposit_list
               (deposit_id, deposit_amount_step1, deposit_date, deposit_screenshot, status, user_id, admin_id, fake_deposit, approved_date)
             VALUES (?, ?, ?, ?, 1, ?, ?, 0, ?)`,
            [depositId, amt, getISTTime(), screenshot || null, userId, userBy, getISTTime()]
          );
          const dlId = dlResult.insertId;

          await conn.query(
            `INSERT INTO tbl_transaction_history
               (d_w_id, transaction_pk, transaction_id, user_id, ${typField}, total_amount, type, t_status, transaction_date, userBy)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [withDepId, dlId, depositId, userId, amt, newBalance, type, tStatus, getISTTime(), userBy]
          );

          await conn.query(
            `INSERT INTO tbl_deposit_log
               (deposit_id, deposit_amount, deposit_amount_step1, deposit_date, ss_time_frame, deposit_screenshot, user_id, status, created_date)
             VALUES (?, ?, ?, ?, 1, ?, ?, 1, ?)`,
            [depositId, amt, amt, getISTTime(), screenshot || null, userId, getISTTime()]
          );
        } else {
          // Method 2 + Withdrawal
          const [bankRows] = await conn.query(
            'SELECT * FROM tbl_user_account WHERE user_id = ? ORDER BY ac_id DESC LIMIT 1',
            [userId]
          );
          const bank = bankRows[0] || {};

          const [wdResult] = await conn.query(
            `INSERT INTO tbl_withdrawal
               (user_id, screen_short, bank_name, pan_number, account_number, ifsc,
                holder_name, withdrawal_amount, account_type, addhar_number,
                upi_id, phone_pay, g_pay, paytm, status, userBy, modified, withdrawal_date, is_add_wd)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '1', ?, ?, ?, 1)`,
            [
              userId, screenshot || null,
              bank.bank_name || null, bank.pan_number || null,
              bank.account_number || null, bank.ifsc || null,
              bank.ac_holder_name || null, amt,
              bank.account_type || null, bank.addhar_number || null,
              bank.upi_id || null, bank.phone_pay || null,
              bank.g_pay || null, bank.paytm || null,
              userBy, getISTTime(), getISTTime(),
            ]
          );

          await conn.query(
            `INSERT INTO tbl_transaction_history
               (d_w_id, withdrawal_id, user_id, ${typField}, total_amount, type, t_status, transaction_date, userBy)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [withDepId, wdResult.insertId, userId, amt, newBalance, type, tStatus, getISTTime(), userBy]
          );
        }
      } else if (method === 3) {
        await conn.query(
          `INSERT INTO tbl_transaction_history
             (d_w_id, user_id, ${typField}, total_amount, type, t_status, transaction_date, userBy, transfer_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [withDepId, userId, amt, newBalance, type, tStatus, getISTTime(), userBy, transferId || null]
        );
      }

      await conn.commit();
      return { savedAs: checksTransactionId ? storedTransactionId : null };
    } catch (err) {
      await conn.rollback();
      // The Deposit List's unique key on the ID is the last line of defence (for
      // example a user deposit saved with that exact ID a moment ago); the admin is
      // asked again and the next free ID is worked out again.
      if (checksTransactionId && err.code === 'ER_DUP_ENTRY' && /uk_deposit_id/.test(String(err.message))) {
        throw duplicateTransactionError(transactionId, { depositId: storedTransactionId, exact: true }, storedTransactionId);
      }
      throw err;
    } finally {
      let discard = false;
      if (lockHeld) {
        try {
          await conn.query('SELECT RELEASE_LOCK(?)', [lockName]);
        } catch {
          // the connection is dropped below so a lock that failed to release can't leak
          discard = true;
        }
      }
      if (discard) {
        conn.destroy();
      } else {
        conn.release();
      }
    }
  }
}

module.exports = new AddWdModel();
