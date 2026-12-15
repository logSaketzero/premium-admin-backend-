const db = require('../config/database');
const { DateTime } = require('luxon');
const { rejectPendingRequestsForFakeDeposit } = require('../utils/fakeDepositRequestRejection');

class FakeDepositModel {

  // Return timestamp string in Asia/Kolkata matching PHP date('Y-m-d H:i:s')
  _indiaTimestamp() {
    return DateTime.now().setZone('Asia/Kolkata').toFormat('yyyy-LL-dd HH:mm:ss');
  }

  async updateFakeDeposit({
    deposit_id,
    fake_deposit,
    admin_id
  }) {

    const query = `
      UPDATE tbl_deposit_list
      SET
        fake_deposit = ?,
        admin_id = ?
      WHERE id = ?
    `;

    const [result] = await db.execute(query, [
      Number(fake_deposit),
      admin_id,
      Number(deposit_id)
    ]);

    return result;
  }

  async getMatchIdsUserBetOn(userId, conn = null) {
    const query = `
      SELECT DISTINCT match_id
      FROM tbl_bet
      WHERE user_id = ?
        AND match_id NOT IN (SELECT match_id FROM tbl_winner)
    `;

    const executor = conn || db;
    const [rows] = await executor.execute(query, [Number(userId)]);
    return rows.map(r => r.match_id);
  }

  // markFakeDeposit runs optionally inside a provided connection (transaction)
  // Returns: { success: true } or { success: false, reason: 'not_found'|'already_marked' }
  async markFakeDeposit(depositId, userId, userBy = 0, conn = null) {
    // Calls outside Wallet Zero (for example checkbox fake marking) still need
    // the deposit flag and pending-request rejection to succeed together.
    if (!conn) {
      const ownConnection = await db.getConnection();
      try {
        await ownConnection.beginTransaction();
        const result = await this.markFakeDeposit(depositId, userId, userBy, ownConnection);
        await ownConnection.commit();
        return result;
      } catch (error) {
        await ownConnection.rollback();
        throw error;
      } finally {
        ownConnection.release();
      }
    }

    const executor = conn;

    const [rows] = await executor.execute(
      `SELECT id, deposit_amount, group_id, fake_deposit FROM tbl_deposit_list WHERE id = ? AND user_id = ? LIMIT 1`,
      [Number(depositId), Number(userId)]
    );

    const deposit = rows && rows[0];
    if (!deposit) {
      return { success: false, reason: 'deposit_not_found' };
    }

    if (Number(deposit.fake_deposit) === 1) {
      return { success: false, reason: 'already_marked' };
    }

    await executor.execute(
      `UPDATE tbl_deposit_list SET fake_deposit = 1, admin_id = ? WHERE id = ? AND user_id = ?`,
      [userBy, Number(depositId), Number(userId)]
    );

    await rejectPendingRequestsForFakeDeposit(executor, userId, userBy);

    // reverse consumed_amount if group exists
    if (deposit.group_id) {
      await executor.execute(
        `UPDATE tbl_bank_groups
         SET consumed_amount = GREATEST(consumed_amount - ?, 0)
         WHERE id = ?`,
        [Number(deposit.deposit_amount), Number(deposit.group_id)]
      );
    }

    return { success: true, deposit };
  }

  async walletZeroChkbox(depositIds = [], userId, userBy = 0) {
    for (const id of depositIds) {
      // best-effort, ignore failures per original flow
      // eslint-disable-next-line no-await-in-loop
      await this.markFakeDeposit(id, userId, userBy);
    }

    return { status: 'success' };
  }

  async walletZero(depositId, userId, userBy = 0) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // 1. mark fake deposit (and reverse consumed_amount) — must stop if already marked or not found
      const markResult = await this.markFakeDeposit(depositId, userId, userBy, conn);
      if (!markResult.success) {
        await conn.rollback();
        if (markResult.reason === 'already_marked') {
          return { status: 'already_marked' };
        }
        if (markResult.reason === 'deposit_not_found') {
          return { status: 'deposit_not_found' };
        }
      }

      // 2. get match ids user bet on (winner not announced)
      const matchIds = await this.getMatchIdsUserBetOn(userId, conn);

      // 3. prepare timestamps
      const nowObj = DateTime.now().setZone('Asia/Kolkata');
      const tsNow = nowObj.toFormat('yyyy-LL-dd HH:mm:ss');
      const last24 = nowObj.minus({ hours: 24 }).toFormat('yyyy-LL-dd HH:mm:ss');

      // 4. fetch active bets from last 24 hours
      let betData = [];
      if (matchIds && matchIds.length) {
        const placeholders = matchIds.map(() => '?').join(',');
        const sql = `SELECT bet_id, match_id, amount FROM tbl_bet WHERE user_id = ? AND status = 1 AND match_id IN (${placeholders}) AND bet_date >= ?`;
        const params = [Number(userId), ...matchIds, last24];
        const [rows] = await conn.execute(sql, params);
        betData = rows;
      }

      // 5. fetch latest wallet balance
      const [thRows] = await conn.execute(
        `SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1`,
        [Number(userId)]
      );
      let total_amount = (thRows && thRows[0] && Number(thRows[0].total_amount)) || 0;

      // 6. insert credit transaction history entries
      if (betData && betData.length) {
        for (const bet of betData) {
          const total_credited_amount = Number(bet.amount) + total_amount;
          const Arrwalet = [
            bet.bet_id,
            bet.match_id,
            Number(userId),
            Number(userBy),
            Number(bet.amount),
            total_credited_amount,
            'Credit',
            'Cancel',
            tsNow
          ];

          await conn.execute(
            `INSERT INTO tbl_transaction_history (bet_id, match_id, user_id, userBy, credit_amount, total_amount, type, t_status, transaction_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            Arrwalet
          );

          total_amount = total_credited_amount;
        }
      }

      // 7. cancel bets
      if (matchIds && matchIds.length) {
        const placeholders = matchIds.map(() => '?').join(',');
        const sql = `UPDATE tbl_bet SET status = 0, cancel_by = 'By Admin' WHERE user_id = ? AND match_id IN (${placeholders})`;
        await conn.execute(sql, [Number(userId), ...matchIds]);
      }

      // 8. insert tbl_with_dep record (ensure column name userBy)
      const arrData = [Number(userId), total_amount, 1, 'Fake Screenshot', 0, tsNow];
      const insertSql = `INSERT INTO tbl_with_dep (user_id, amount, trans_type, reasons, userBy, created_date) VALUES (?, ?, ?, ?, ?, ?)`;
      const [insertRes] = await conn.execute(insertSql, arrData);
      const insertedId = insertRes.insertId || 0;

      // 9. insert debit transaction history entry
      const TranHist = [insertedId, 0, null, Number(userId), Number(userBy), total_amount, 0, 'Debit', 'Withdrawal by Admin', tsNow];
      await conn.execute(
        `INSERT INTO tbl_transaction_history (d_w_id, transaction_pk, transaction_id, user_id, userBy, debit_amount, total_amount, type, t_status, transaction_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        TranHist
      );

      // 10. cancel latest pending withdrawal
      const [wRows] = await conn.execute(`SELECT id, status FROM tbl_withdrawal WHERE user_id = ? ORDER BY id DESC LIMIT 1`, [Number(userId)]);
      const latestWithdrawal = wRows && wRows[0];
      if (latestWithdrawal && Number(latestWithdrawal.status) === 0) {
        // userBy / modified: who cancelled it and when (the Cancelled Withdrawal Report shows both)
        await conn.execute(`UPDATE tbl_withdrawal SET status = '2', cancelBy = 'By Admin', cancel_reason = 'FAKE SCREENSHOT', userBy = COALESCE(NULLIF(?, 0), userBy), modified = ? WHERE id = ?`, [Number(userBy) || 0, tsNow, Number(latestWithdrawal.id)]);
      }

      await conn.commit();

      return { status: 'success', match_ids: matchIds, total_amount };
    } catch (err) {
      try {
        await conn.rollback();
      } catch (e) {
        // ignore
      }
      throw err;
    } finally {
      conn.release();
    }
  }

  async walletZeroBlock(depositId, userId, userBy = 0) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // reuse walletZero logic but inside this transaction
      const markResult = await this.markFakeDeposit(depositId, userId, userBy, conn);
      if (!markResult.success) {
        await conn.rollback();
        if (markResult.reason === 'already_marked') {
          return { status: 'already_marked' };
        }
        if (markResult.reason === 'deposit_not_found') {
          return { status: 'deposit_not_found' };
        }
      }

      const matchIds = await this.getMatchIdsUserBetOn(userId, conn);

      const nowObj = DateTime.now().setZone('Asia/Kolkata');
      const tsNow = nowObj.toFormat('yyyy-LL-dd HH:mm:ss');
      const last24 = nowObj.minus({ hours: 24 }).toFormat('yyyy-LL-dd HH:mm:ss');

      let betData = [];
      if (matchIds && matchIds.length) {
        const placeholders = matchIds.map(() => '?').join(',');
        const sql = `SELECT bet_id, match_id, amount FROM tbl_bet WHERE user_id = ? AND status = 1 AND match_id IN (${placeholders}) AND bet_date >= ?`;
        const params = [Number(userId), ...matchIds, last24];
        const [rows] = await conn.execute(sql, params);
        betData = rows;
      }

      const [thRows] = await conn.execute(
        `SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1`,
        [Number(userId)]
      );
      let total_amount = (thRows && thRows[0] && Number(thRows[0].total_amount)) || 0;

      if (betData && betData.length) {
        for (const bet of betData) {
          const total_credited_amount = Number(bet.amount) + total_amount;
          const Arrwalet = [
            bet.bet_id,
            bet.match_id,
            Number(userId),
            Number(userBy),
            Number(bet.amount),
            total_credited_amount,
            'Credit',
            'Cancel',
            tsNow
          ];

          await conn.execute(
            `INSERT INTO tbl_transaction_history (bet_id, match_id, user_id, userBy, credit_amount, total_amount, type, t_status, transaction_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            Arrwalet
          );

          total_amount = total_credited_amount;
        }
      }

      if (matchIds && matchIds.length) {
        const placeholders = matchIds.map(() => '?').join(',');
        const sql = `UPDATE tbl_bet SET status = 0, cancel_by = 'By Admin' WHERE user_id = ? AND match_id IN (${placeholders})`;
        await conn.execute(sql, [Number(userId), ...matchIds]);
      }

      const arrData = [Number(userId), total_amount, 1, 'Fake Screenshot', 0, tsNow];
      const insertSql = `INSERT INTO tbl_with_dep (user_id, amount, trans_type, reasons, userBy, created_date) VALUES (?, ?, ?, ?, ?, ?)`;
      const [insertRes] = await conn.execute(insertSql, arrData);
      const insertedId = insertRes.insertId || 0;

      const TranHist = [insertedId, 0, null, Number(userId), Number(userBy), total_amount, 0, 'Debit', 'Withdrawal by Admin', tsNow];
      await conn.execute(
        `INSERT INTO tbl_transaction_history (d_w_id, transaction_pk, transaction_id, user_id, userBy, debit_amount, total_amount, type, t_status, transaction_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        TranHist
      );

      // block user — if this fails, rollback entire transaction
      const [blockRes] = await conn.execute(`UPDATE tbl_registration SET status = 0 WHERE id = ?`, [Number(userId)]);
      // mysql2 returns OkPacket, check affectedRows
      if (!blockRes || blockRes.affectedRows === 0) {
        await conn.rollback();
        return { status: 'internal_server_error', message: 'Failed to block user' };
      }

      const [wRows] = await conn.execute(`SELECT id, status FROM tbl_withdrawal WHERE user_id = ? ORDER BY id DESC LIMIT 1`, [Number(userId)]);
      const latestWithdrawal = wRows && wRows[0];
      if (latestWithdrawal && Number(latestWithdrawal.status) === 0) {
        // userBy / modified: who cancelled it and when (the Cancelled Withdrawal Report shows both)
        await conn.execute(`UPDATE tbl_withdrawal SET status = '2', cancelBy = 'By Admin', cancel_reason = 'FAKE SCREENSHOT', userBy = COALESCE(NULLIF(?, 0), userBy), modified = ? WHERE id = ?`, [Number(userBy) || 0, tsNow, Number(latestWithdrawal.id)]);
      }

      await conn.commit();

      return { status: 'success', match_ids: matchIds, total_amount };
    } catch (err) {
      try {
        await conn.rollback();
      } catch (e) {
        // ignore
      }
      throw err;
    } finally {
      conn.release();
    }
  }

  buildWhereClause(params) {
    let where = ' WHERE dl.fake_deposit = 1 ';
    const values = [];

    if (params.by_user) {
      where += ' AND dl.user_id = ? ';
      values.push(params.by_user);
    }

    if (params.day_type === '1' && params.ddate) {
      where += ' AND DATE(dl.approved_date) = ? ';
      values.push(params.ddate);
      if (params.from_time) {
        where += " AND DATE_FORMAT(dl.approved_date, '%H:%i') >= ? ";
        values.push(params.from_time);
      }
      if (params.to_time) {
        where += " AND DATE_FORMAT(dl.approved_date, '%H:%i') <= ? ";
        values.push(params.to_time);
      }
    }

    if (params.day_type === '2') {
      if (params.from_date) {
        where += ' AND DATE(dl.approved_date) >= ? ';
        values.push(params.from_date);
      }
      if (params.to_date) {
        where += ' AND DATE(dl.approved_date) <= ? ';
        values.push(params.to_date);
      }
    }

    return { where, values };
  }

  async fetchList(params) {
    const { limit, offset } = params;
    const { where, values } = this.buildWhereClause(params);

    const query = `
      SELECT
        dl.id, dl.user_id, dl.admin_id,
        dl.deposit_id        AS transaction_id,
        dl.deposit_amount, dl.deposit_amount_step1,
        dl.deposit_date, dl.deposit_screenshot,
        dl.bank_owner_name, dl.status, dl.approved_date,
        TRIM(CONCAT(IFNULL(r.first_name, ''), ' ', IFNULL(r.last_name, ''))) AS full_name,
        IFNULL(r.phone, '-') AS phone,
        IFNULL(a.name, '-')  AS admin_name
      FROM tbl_deposit_list dl
      LEFT JOIN tbl_registration r ON r.id = dl.user_id
      LEFT JOIN tbl_admin a ON a.id = dl.admin_id
      ${where}
      ORDER BY dl.id DESC
      LIMIT ? OFFSET ?
    `;

    values.push(Number(limit), Number(offset));
    const [rows] = await db.execute(query, values);
    return rows;
  }

  async countList(params) {
    const { where, values } = this.buildWhereClause(params);
    const [rows] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM tbl_deposit_list dl
       LEFT JOIN tbl_registration r ON r.id = dl.user_id
       LEFT JOIN tbl_admin a ON a.id = dl.admin_id
       ${where}`,
      values
    );
    return rows?.[0]?.total || 0;
  }
}

module.exports = new FakeDepositModel();
