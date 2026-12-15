const db = require('../config/database');

// 'YYYY-MM-DD' from whatever the query validator hands over (Joi turns a date into a full ISO timestamp).
const toDay = (value) => String(value).slice(0, 10);

class WithdrawalReportModel {
  // The admin a withdrawal belongs to: assigned to, else the one who transferred it, else the one who
  // last posted a transaction for it. Used by the Withdrawal Report (done transfers).
  getAdminExpr(alias = '') {
    const p = alias ? `${alias}.` : '';
    const tableId = alias ? `${p}id` : 'tbl_withdrawal.id';

    return `COALESCE(
      ${p}admin_id,
      ${p}userBy,
      (
        SELECT th.userBy
        FROM tbl_transaction_history th
        WHERE th.withdrawal_id = ${tableId}
          AND th.userBy IS NOT NULL
        ORDER BY th.trans_id DESC
        LIMIT 1
      )
    )`;
  }

  // The admin who cancelled a withdrawal (Cancelled Withdrawal Report). The admin cancel stores the
  // cancelling admin in userBy; cancellations made before that was recorded fall back to the admin the
  // request was assigned to, then to the admin on its last transaction. NULLIF: 0 means "nobody".
  getCancelAdminExpr(alias = '') {
    const p = alias ? `${alias}.` : '';
    const tableId = alias ? `${p}id` : 'tbl_withdrawal.id';

    return `COALESCE(
      NULLIF(${p}userBy, 0),
      NULLIF(${p}admin_id, 0),
      (
        SELECT th.userBy
        FROM tbl_transaction_history th
        WHERE th.withdrawal_id = ${tableId}
          AND th.userBy IS NOT NULL
          AND th.userBy <> 0
        ORDER BY th.trans_id DESC
        LIMIT 1
      )
    )`;
  }

  // The admin the report row shows: a cancelled report shows who cancelled it, a done report the admin it
  // belongs to (see the two expressions above).
  getReportAdminExpr(params, alias = '') {
    return params.status === '2' ? this.getCancelAdminExpr(alias) : this.getAdminExpr(alias);
  }

  // The tables the list / count / summary read from. The user and admin tables are joined only when
  // they are needed (the search box, the list's name columns), so the plain totals stay a single-table scan.
  buildFrom(params, withJoins) {
    if (!withJoins) return 'tbl_withdrawal w';
    const adminExpr = this.getReportAdminExpr(params, 'w');
    return `tbl_withdrawal w
         LEFT JOIN tbl_registration r ON r.id = w.user_id
         LEFT JOIN tbl_admin       a ON a.id = ${adminExpr}`;
  }

  // ORDER BY for the list. Only the two exact values are accepted and nothing from the request is put
  // into the SQL. Equal amounts are common, so ties fall back to newest first: LIMIT/OFFSET needs a total
  // order, or a row could repeat on one page and go missing from the next.
  getOrderBy(params) {
    if (params.sort === 'amount_desc') return 'w.withdrawal_amount DESC, w.id DESC';
    if (params.sort === 'amount_asc') return 'w.withdrawal_amount ASC, w.id DESC';
    return 'w.id DESC';
  }

  // Search box (`q`): amount, user name or admin name, over every record the other filters select (all
  // pages), not just the rows on screen. Needs the `r` and `a` joins of buildFrom(). The text is matched
  // as plain text: LIKE wildcards typed by the user are escaped.
  buildSearchClause(params) {
    const q = typeof params.q === 'string' ? params.q.trim() : '';
    if (!q) return { sql: '', values: [] };

    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    return {
      sql: ` AND (
        CAST(w.withdrawal_amount AS CHAR) LIKE ?
        OR r.first_name LIKE ?
        OR r.last_name LIKE ?
        OR CONCAT(IFNULL(r.first_name, ''), ' ', IFNULL(r.last_name, '')) LIKE ?
        OR a.name LIKE ?
        OR a.user_name LIKE ?
      )`,
      values: [like, like, like, like, like, like],
    };
  }

  buildWhereClause(params, alias = '') {
    const p = alias ? `${alias}.` : '';
    const reportStatus = params.status === '2' ? '2' : '1';
    const isCancelled = reportStatus === '2';
    const adminExpr = isCancelled ? this.getCancelAdminExpr(alias) : this.getAdminExpr(alias);
    let where = `WHERE ${p}status = ?`;
    const values = [reportStatus];

    if (params.user_id) {
      where += ` AND ${p}user_id = ?`;
      values.push(Number(params.user_id));
    }

    if (params.admin_by) {
      if (isCancelled) {
        // "Cancelled by this admin": a request the user cancelled themselves is not one.
        where += ` AND NOT FIND_IN_SET('By User', ${p}cancelBy) AND ${adminExpr} = ?`;
      } else {
        where += ` AND ${adminExpr} = ?`;
      }
      values.push(Number(params.admin_by));
    }

    if (isCancelled) {
      // A cancelled request has no withdrawal_date (that is set when a transfer is done); the day it
      // was cancelled is in `modified`, which both cancel paths now set. Range form so the
      // (status, modified) index can be used.
      if (params.day_type === '1' && params.ddate) {
        where += ` AND ${p}modified >= ? AND ${p}modified < DATE_ADD(?, INTERVAL 1 DAY)`;
        values.push(toDay(params.ddate), toDay(params.ddate));
      }

      if (params.day_type === '2') {
        if (params.from_date) {
          where += ` AND ${p}modified >= ?`;
          values.push(toDay(params.from_date));
        }
        if (params.to_date) {
          where += ` AND ${p}modified < DATE_ADD(?, INTERVAL 1 DAY)`;
          values.push(toDay(params.to_date));
        }
      }

      return { where, values };
    }

    if (params.day_type === '1' && params.ddate) {
      where += ` AND DATE(${p}withdrawal_date) = ?`;
      values.push(params.ddate);
    }

    if (params.day_type === '2') {
      if (params.from_date) {
        where += ` AND DATE(${p}withdrawal_date) >= ?`;
        values.push(params.from_date);
      }
      if (params.to_date) {
        where += ` AND DATE(${p}withdrawal_date) <= ?`;
        values.push(params.to_date);
      }
    }

    return { where, values };
  }

  // Simple totals — no joins, used by the /summary endpoint
  async fetchSummary(params) {
    try {
      const search = this.buildSearchClause(params);
      const { where, values } = this.buildWhereClause(params, 'w');
      const [rows] = await db.query(
        `SELECT
           COALESCE(SUM(w.withdrawal_amount), 0)                                     AS total_withdrawal,
           COALESCE(SUM(w.withdrawal_amount * IFNULL(w.charge_percent, 0) / 100), 0) AS total_charge
         FROM ${this.buildFrom(params, Boolean(search.sql))}
         ${where}${search.sql}`,
        [...values, ...search.values]
      );
      return {
        total_withdrawal: Number(rows?.[0]?.total_withdrawal || 0),
        total_charge:     Number(rows?.[0]?.total_charge     || 0),
      };
    } catch (error) {
      console.log('Withdrawal Report fetchSummary Error =>', error);
      throw error;
    }
  }

  async fetchList(params) {
    try {
      const { limit, offset } = params;
      const isCancelled = params.status === '2';
      const { where, values } = this.buildWhereClause(params, 'w');
      const search = this.buildSearchClause(params);
      const adminExpr = isCancelled ? this.getCancelAdminExpr('w') : this.getAdminExpr('w');

      // Cancelled Withdrawal Report only: who cancelled it, why and when. A request the user cancelled
      // shows the user's own name; one an admin cancelled shows that admin.
      const cancelledColumns = isCancelled
        ? `,
           w.cancel_reason,
           w.cancelBy                                                               AS cancel_by,
           w.modified                                                               AS cancelled_at,
           CASE
             WHEN FIND_IN_SET('By User', w.cancelBy)  THEN 'user'
             WHEN FIND_IN_SET('By Admin', w.cancelBy) THEN 'admin'
             ELSE NULL
           END                                                                      AS cancelled_by_type,
           CASE
             WHEN FIND_IN_SET('By User', w.cancelBy)
               THEN NULLIF(TRIM(CONCAT(IFNULL(r.first_name, ''), ' ', IFNULL(r.last_name, ''))), '')
             ELSE COALESCE(a.name, a.user_name)
           END                                                                      AS cancelled_by_name`
        : '';

      const [rows] = await db.query(
        `SELECT
           w.id, w.user_id, ${adminExpr} AS admin_id,
           w.withdrawal_amount,
           IFNULL(w.charge_percent, 0)                                             AS charge_percent,
           ROUND(w.withdrawal_amount * IFNULL(w.charge_percent, 0) / 100, 2)       AS charge_amount,
           IFNULL(w.holder_name, '-')                                               AS holder_name,
           w.account_number, w.ifsc, w.bank_name,
           w.screen_short                                                           AS screenshot,
           w.transactionID AS transaction_id, w.status, w.withdrawal_date,
           TRIM(CONCAT(IFNULL(r.first_name, ''), ' ', IFNULL(r.last_name, '')))    AS full_name,
           IFNULL(r.phone, '-')                                                     AS phone,
           COALESCE(a.name, a.user_name, '-')                                       AS admin_name${cancelledColumns}
         FROM ${this.buildFrom(params, true)}
         ${where}${search.sql}
         ORDER BY ${this.getOrderBy(params)}
         LIMIT ? OFFSET ?`,
        [...values, ...search.values, Number(limit), Number(offset)]
      );
      return rows;
    } catch (error) {
      console.log('Withdrawal Report fetchList Error =>', error);
      throw error;
    }
  }

  async countList(params) {
    try {
      const search = this.buildSearchClause(params);
      const { where, values } = this.buildWhereClause(params, 'w');
      const [rows] = await db.query(
        `SELECT COUNT(*) AS total FROM ${this.buildFrom(params, Boolean(search.sql))} ${where}${search.sql}`,
        [...values, ...search.values]
      );
      return Number(rows?.[0]?.total || 0);
    } catch (error) {
      console.log('Withdrawal Report countList Error =>', error);
      throw error;
    }
  }
}

module.exports = new WithdrawalReportModel();
