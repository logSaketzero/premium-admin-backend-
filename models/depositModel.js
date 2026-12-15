const db = require('../config/database');
const { getISTTime } = require('../utils/timeHelper');
const { SUPER_ADMINS } = require('../config/superAdmins');
const { DEPOSIT_APPROVAL_AUTHORITY } = require('../config/depositApproval');

// The amount shown in the Deposit List's Amount column: the amount the user entered
// (deposit_amount_step1), which is also the amount credited to the wallet and the one the Deposit
// Report adds up. The amount read from the screenshot (deposit_amount) is not used here. Used for
// the `amount` column, for the global search and for sorting by amount, so all three always match
// what is displayed.
const AMOUNT_EXPR = `dl.deposit_amount_step1`;

class DepositModel {

  buildWhereClause(params) {

    let where = ` WHERE 1 = 1 `;
    const values = [];

    where += `
      AND dl.deposit_id IS NOT NULL
      AND IFNULL(dl.fake_deposit, 0) = 0
    `;

    // user filter
    if (params.user_id) {

      where += `
      AND dl.user_id = ?
    `;

      values.push(params.user_id);
    }

    // today filter
    if (params.today == '1') {

      where += `
        AND DATE(dl.approved_date) = CURDATE()
      `;
    }

    // single date
    if (params.date) {

      where += `
      AND DATE(dl.approved_date) = ?
    `;

      values.push(params.date);
    }

    // start date
    if (params.startDate) {

      where += `
      AND DATE(dl.approved_date) >= ?
    `;

      values.push(params.startDate);
    }

    // end date
    if (params.endDate) {

      where += `
      AND DATE(dl.approved_date) <= ?
    `;

      values.push(params.endDate);
    }

    // status filter -- mirrors the Status column's own badge logic
    // (StatusCell / getDepositApprovalState) rather than trusting
    // dl.verified alone: some legacy rows were verified=1 under the old
    // single-admin-approval rules but only have ONE non-super approval in
    // the ledger, which the current dual-approval rules render as the
    // yellow "Approved (1/2)" state, not green "Approved".
    // 'approved' = green (a super admin approved, or two different admins
    // approved, or verified=1 with no admin-ledger entries at all --
    // pre-ledger legacy data);
    // 'pending' = everything else (plain "Approve" and yellow "1/2").
    const isFullyApprovedExpr = `
      (
        EXISTS (
          SELECT 1 FROM tbl_deposit_approval da
          WHERE da.deposit_id = dl.id AND da.role = 'super_admin' AND da.status = 'approved'
        )
        OR (
          SELECT COUNT(DISTINCT da3.admin_id) FROM tbl_deposit_approval da3
          WHERE da3.deposit_id = dl.id AND da3.role = 'admin' AND da3.status = 'approved'
        ) >= 2
        OR (
          dl.verified = 1
          AND NOT EXISTS (
            SELECT 1 FROM tbl_deposit_approval da2
            WHERE da2.deposit_id = dl.id AND da2.role = 'admin' AND da2.status = 'approved'
          )
        )
      )
    `;

    if (params.ownView && params.viewerAdminId) {

      // A normal admin's Status filter is about that admin's own work only:
      // 'approved' = records this admin approved (and still has approved),
      // 'pending' = records still waiting for this admin (see below).
      const approvedByMeExpr = `
        EXISTS (
          SELECT 1 FROM tbl_deposit_approval dam
          WHERE dam.deposit_id = dl.id AND dam.admin_id = ? AND dam.role = 'admin' AND dam.status = 'approved'
        )
      `;

      if (params.status === 'approved') {
        where += ` AND ${approvedByMeExpr} `;
        values.push(Number(params.viewerAdminId));
      } else if (params.status === 'pending') {
        // Still waiting for this admin: not approved by them, and not already finished by others (a super admin, or
        // two admins, or an old verified record), because there is nothing left for this admin to do on those.
        where += ` AND NOT ${approvedByMeExpr} AND NOT ${isFullyApprovedExpr} `;
        values.push(Number(params.viewerAdminId));
      }
    } else if (params.status === 'approved') {

      where += ` AND ${isFullyApprovedExpr} `;
    } else if (params.status === 'pending') {

      where += ` AND NOT ${isFullyApprovedExpr} `;
    }

    // Transaction ID filter — its own field in the filter bar, separate from
    // the "Search User" dropdown (`search`) and the global search box (`q`).
    // Partial match on the transaction ID the user submitted (deposit_id);
    // LIKE wildcards in the input are escaped so an ID is matched literally.
    const transactionId = String(params.transaction_id ?? '').trim();

    if (transactionId) {

      where += ` AND dl.deposit_id LIKE ? `;

      values.push(`%${transactionId.replace(/[\\%_]/g, '\\$&')}%`);
    }

    // Bank Owner Name filter — its own field in the filter bar (the global
    // search box `q` also matches this column, among several others). Every
    // word typed must appear somewhere in the name, in any order, so
    // "sharma rahul" finds "RAHUL KUMAR SHARMA"; matching is partial and
    // case-insensitive (the column's collation), and LIKE wildcards in the
    // input are escaped so the name is matched literally.
    const bankOwnerWords = String(params.bank_owner_name ?? '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 5);

    bankOwnerWords.forEach((word) => {

      where += ` AND dl.bank_owner_name LIKE ? `;

      values.push(`%${word.replace(/[\\%_]/g, '\\$&')}%`);
    });

    // search filter — drives the "Search User" dropdown selection
    // (matches identity fields only: deposit_id, name, phone)
    if (params.search) {

      where += `
        AND (
          dl.deposit_id LIKE ?
          OR r.first_name LIKE ?
          OR r.last_name LIKE ?
          OR r.phone LIKE ?
        )
      `;

      values.push(
        `%${params.search}%`,
        `%${params.search}%`,
        `%${params.search}%`,
        `%${params.search}%`
      );
    }

    // global column search (DataTables-style search box) — separate
    // param `q` so it doesn't collide with the "Search User" dropdown's
    // `search` above; the two can be applied together (AND).
    //
    // Covers exactly the columns requested: Name, Phone, Transaction ID,
    // Amount, Transaction Date, Bank Owner Name.
    //
    // "Transaction Date" mirrors the frontend's getCreatedDate() fallback
    // under that column header (see deposit-list-columns.tsx): prefer
    // dl.deposit_date, fall back to dl.approved_date.
    //
    // IMPORTANT: dl.deposit_date is `varchar(255)` holding free-text like
    // "10:38 am on 17 Jun 2024" — NOT a real DATE/DATETIME. Wrapping it in
    // DATE_FORMAT() (which expects a real date) makes MySQL try to parse
    // that string as a date and silently return NULL, so it would never
    // match. Only dl.approved_date (a genuine `datetime` column) is safe
    // to DATE_FORMAT; deposit_date is matched as the plain string it is.
    if (params.q) {

      const like = `%${params.q}%`;
      const transactionDateCellExpr = `
        CASE
          WHEN dl.deposit_date IS NOT NULL AND dl.deposit_date != ''
            THEN dl.deposit_date
          ELSE DATE_FORMAT(dl.approved_date, '%d-%m-%Y %H:%i:%s')
        END
      `;

      where += `
        AND (
          dl.deposit_id LIKE ?
          OR r.first_name LIKE ?
          OR r.last_name LIKE ?
          OR CONCAT(IFNULL(r.first_name, ''), ' ', IFNULL(r.last_name, '')) LIKE ?
          OR r.phone LIKE ?
          OR CAST(${AMOUNT_EXPR} AS CHAR) LIKE ?
          OR IFNULL(dl.bank_owner_name, '') LIKE ?
          OR ${transactionDateCellExpr} LIKE ?
        )
      `;

      values.push(
        like, like, like, like, like, like, like, like
      );
    }

    return {
      where,
      values
    };
  }

  buildMainQuery(whereClause) {
    return `
    SELECT
      dl.id,
      dl.user_id,
      dl.admin_id,
      IFNULL(a.name, '-') AS admin_name,
      dl.deposit_id AS transaction_id,
       CASE
        WHEN dl.deposit_id IS NOT NULL
        AND dl.deposit_id != ''
        AND (
            SELECT COUNT(*)
            FROM tbl_deposit_list d2
            WHERE d2.deposit_id = dl.deposit_id
              AND d2.deposit_id IS NOT NULL
              AND d2.deposit_id != ''
              AND IFNULL(d2.fake_deposit, 0) = 0
        ) > 1
        THEN 1
        ELSE 0
      END AS highlight_red,
      dl.deposit_date,
      dl.deposit_amount,
      dl.deposit_amount_step1,
      dl.deposit_screenshot,
      dl.verified,
      IFNULL(dl.bank_owner_name, '-') AS bank_owner_name,
      dl.status,
      dl.approved_date,
      r.first_name,
      r.last_name,
      CASE
        WHEN r.id IS NULL THEN 'Unknown User'
        ELSE CONCAT(
          IFNULL(r.first_name, ''),
          ' ',
          IFNULL(r.last_name, '')
        )
      END AS full_name,
      IFNULL(r.phone, '-') AS phone,
      IFNULL(dl.deposit_screenshot, '') AS screenshot,
      ${AMOUNT_EXPR} AS amount,
      CASE
        WHEN dl.status = 1 THEN 'Approved'
        WHEN dl.status = 2 THEN 'Rejected'
        ELSE 'Pending'
      END AS deposit_status,
      IFNULL(dl.fake_deposit, 0) AS fake_deposit,
      DATE_FORMAT(
      dl.approved_date,
      '%d-%m-%Y %H:%i:%s'
    ) AS transaction_date,
      DATE(dl.approved_date) AS date
    FROM tbl_deposit_list dl
    LEFT JOIN tbl_registration r
    ON r.id = dl.user_id
    LEFT JOIN tbl_admin a
    ON a.id = dl.admin_id
    ${whereClause}
  `;
  }
  async fetchDeposits(params) {

    const {
      limit,
      offset
    } = params;

    const { where, values } =
      this.buildWhereClause(params);

    // Newest first, unless the "Amount: High to Low" button asked for `sort=amount_desc`: highest
    // amount first across ALL pages. Only that exact value is accepted (anything else keeps the
    // default order, and nothing from the request is put into the SQL). Equal amounts are common,
    // so ties fall back to newest first and then id: LIMIT/OFFSET needs a total order, or a row
    // could repeat on one page and go missing from the next.
    const orderBy = params.sort === 'amount_desc'
      ? `${AMOUNT_EXPR} DESC, dl.approved_date DESC, dl.id DESC`
      : `dl.approved_date DESC`;

    const query = `
      ${this.buildMainQuery(where)}

      ORDER BY ${orderBy}

      LIMIT ? OFFSET ?
    `;

    values.push(Number(limit));
    values.push(Number(offset));

    const [rows] =
      await db.execute(query, values);

    return rows;
  }

  async countDeposits(params) {

    const { where, values } =
      this.buildWhereClause(params);

    const query = `
      SELECT COUNT(*) AS total

      FROM tbl_deposit_list dl

      LEFT JOIN tbl_registration r
      ON r.id = dl.user_id

      ${where}
    `;

    const [rows] =
      await db.execute(query, values);

    return rows?.[0]?.total || 0;
  }

  async fetchDepositUsersDropdown(search = '') {

    let query = `
      SELECT

        id,

        first_name,

        last_name,

        phone,

        CONCAT(
          IFNULL(first_name, ''),
          ' ',
          IFNULL(last_name, ''),
          ' - ',
          IFNULL(phone, '')
        ) AS label

      FROM tbl_registration

      WHERE status = 1
    `;

    const values = [];

    if (search) {

      query += `
        AND (
          first_name LIKE ?
          OR last_name LIKE ?
          OR phone LIKE ?
        )
      `;

      values.push(
        `%${search}%`,
        `%${search}%`,
        `${search}%`
      );
    }

    query += `
      ORDER BY first_name ASC
      LIMIT 20
    `;

    const [rows] =
      await db.execute(query, values);

    return rows;
  }

  // --- Deposit Approval Methods (migrated from PHP Common_model) ---

  async getActiveSuperApproval(depositId) {
    const [rows] = await db.execute(
      `SELECT * FROM tbl_deposit_approval
       WHERE deposit_id = ? AND role = 'super_admin' AND status = 'approved'
       ORDER BY approved_at ASC
       LIMIT 1`,
      [Number(depositId)]
    );
    return rows[0] || null;
  }

  async recordDepositApproval(depositId, adminId, authority = null) {
    if (!depositId || !adminId) return false;

    const role = authority?.role || (
      SUPER_ADMINS.includes(Number(adminId)) ? 'super_admin' : 'admin'
    );
    const authoritySource = authority?.source || (
      role === 'super_admin'
        ? DEPOSIT_APPROVAL_AUTHORITY.REAL_SUPER_ADMIN
        : DEPOSIT_APPROVAL_AUTHORITY.NORMAL_ADMIN
    );
    const delegatedGrantId = authority?.delegatedGrantId || null;
    const isSuper = role === 'super_admin';

    if (isSuper) {
      const activeSuper = await this.getActiveSuperApproval(depositId);
      if (activeSuper && Number(activeSuper.admin_id) !== Number(adminId)) {
        return false; // another super already has an active approval
      }
    }

    const [existing] = await db.execute(
      `SELECT * FROM tbl_deposit_approval
       WHERE deposit_id = ? AND admin_id = ? AND role = ?
       ORDER BY id DESC
       LIMIT 1`,
      [Number(depositId), Number(adminId), role]
    );

    const row = existing[0] || null;

    if (row) {
      if (row.status === 'approved') {
        return true; // idempotent
      }
      // re-activate a previously revoked row
      const [result] = await db.execute(
        `UPDATE tbl_deposit_approval
         SET status = 'approved',
             role = ?,
             authority_source = ?,
             delegated_grant_id = ?,
             approved_at = ?,
             revoked_at = NULL
         WHERE id = ?`,
        [role, authoritySource, delegatedGrantId, getISTTime(), row.id]
      );
      return result.affectedRows > 0;
    }

    const [result] = await db.execute(
      `INSERT INTO tbl_deposit_approval
         (deposit_id, admin_id, role, authority_source, delegated_grant_id, status, approved_at)
       VALUES (?, ?, ?, ?, ?, 'approved', ?)`,
      [Number(depositId), Number(adminId), role, authoritySource, delegatedGrantId, getISTTime()]
    );
    return result.affectedRows > 0;
  }

  async revokeDepositApproval(depositId, adminId, role = null) {
    if (!depositId || !adminId) return false;

    const roleFilter = role ? ' AND role = ?' : '';
    const params = role
      ? [getISTTime(), Number(depositId), Number(adminId), role]
      : [getISTTime(), Number(depositId), Number(adminId)];

    const [result] = await db.execute(
      `UPDATE tbl_deposit_approval
       SET status = 'revoked', revoked_at = ?
       WHERE deposit_id = ? AND admin_id = ? AND status = 'approved'${roleFilter}`,
      params
    );
    return result.affectedRows > 0;
  }

  async revokeDepositApprovalById(approvalId) {
    if (!approvalId) return false;

    const [result] = await db.execute(
      `UPDATE tbl_deposit_approval
       SET status = 'revoked', revoked_at = ?
       WHERE id = ? AND status = 'approved'`,
      [getISTTime(), Number(approvalId)]
    );
    return result.affectedRows > 0;
  }

  async canRevokeDepositApproval(depositId, adminId) {
    const isSuper = SUPER_ADMINS.includes(Number(adminId));

    if (isSuper) {
      const activeSuper = await this.getActiveSuperApproval(depositId);
      if (!activeSuper) {
        return [false, 'No active Super Admin approval to revoke.', null];
      }
      return [true, null, Number(activeSuper.admin_id)];
    }

    // Normal admin — must revoke own active row, and no active super may exist
    const [ownRows] = await db.execute(
      `SELECT * FROM tbl_deposit_approval
       WHERE deposit_id = ? AND admin_id = ? AND role = 'admin' AND status = 'approved'`,
      [Number(depositId), Number(adminId)]
    );

    if (!ownRows[0]) {
      return [false, 'You have not approved this deposit.', null];
    }

    // Normal admins are blocked once a super admin has approved
    const [superRows] = await db.execute(
      `SELECT COUNT(*) AS cnt FROM tbl_deposit_approval
       WHERE deposit_id = ? AND role = 'super_admin' AND status = 'approved'`,
      [Number(depositId)]
    );

    if (superRows[0].cnt > 0) {
      return [false, 'Super Admin has approved this deposit \u2014 revoke not allowed.', null];
    }

    return [true, null, Number(adminId)];
  }

  // Runs fn() while holding a database-wide lock for this one deposit, so two
  // approval clicks on the same deposit (different admins, or two tabs of the
  // same admin) are handled one after the other, each against the state the
  // previous one left. A named lock is used because the approval steps run on
  // separate pooled connections, and it also works across cluster workers.
  async withApprovalLock(depositId, fn) {
    const lockName = `deposit_approval_${Number(depositId)}`;
    const connection = await db.getConnection();
    let lockHeld = false;
    let released = false;

    try {
      const [[row]] = await connection.query('SELECT GET_LOCK(?, 5) AS got', [lockName]);
      if (!row.got) {
        const error = new Error('Another admin is updating this deposit right now. Please try again.');
        error.statusCode = 409;
        error.errorCode = 'APPROVAL_BUSY';
        throw error;
      }
      lockHeld = true;

      return await fn();
    } finally {
      if (lockHeld) {
        try {
          await connection.query('SELECT RELEASE_LOCK(?)', [lockName]);
          released = true;
        } catch {
          // fall through: the connection is destroyed below so the lock can't leak
        }
      }
      if (lockHeld && !released) {
        connection.destroy();
      } else {
        connection.release();
      }
    }
  }

  async getDepositApprovalState(depositId) {
    const state = { has_super: false, admin_count: 0, aggregated: false, color: 'default' };
    if (!depositId) return state;

    const [superRows] = await db.execute(
      `SELECT COUNT(*) AS cnt FROM tbl_deposit_approval
       WHERE deposit_id = ? AND role = 'super_admin' AND status = 'approved'`,
      [Number(depositId)]
    );
    state.has_super = superRows[0].cnt > 0;

    const [adminRows] = await db.execute(
      `SELECT COUNT(DISTINCT admin_id) AS cnt FROM tbl_deposit_approval
       WHERE deposit_id = ? AND role = 'admin' AND status = 'approved'`,
      [Number(depositId)]
    );
    state.admin_count = Number(adminRows[0].cnt);

    state.aggregated = state.has_super || state.admin_count >= 2;

    // green = fully approved (a super admin, or two admins); yellow = one admin so far
    if (state.aggregated) {
      state.color = 'green';
    } else if (state.admin_count > 0) {
      state.color = 'yellow';
    }

    return state;
  }

  async getDepositApprovers(depositId, activeOnly = false) {
    let query = `
       SELECT da.id, da.admin_id, da.role, da.authority_source, da.delegated_grant_id,
              da.status, da.approved_at, da.revoked_at,
             a.name AS admin_name
      FROM tbl_deposit_approval da
      LEFT JOIN tbl_admin a ON a.id = da.admin_id
      WHERE da.deposit_id = ?
    `;
    const values = [Number(depositId)];

    if (activeOnly) {
      query += ` AND da.status = 'approved'`;
    }

    query += ` ORDER BY da.approved_at ASC`;

    const [rows] = await db.execute(query, values);
    return rows;
  }

  async getDepositApproversLabel(depositId) {
    const rows = await this.getDepositApprovers(depositId, true);
    if (!rows || rows.length === 0) return '';

    const parts = rows.map(r => {
      const name = r.admin_name ? r.admin_name : ('#' + r.admin_id);
      return r.role === 'super_admin' ? (name + '*') : name;
    });

    return parts.join(', ');
  }

  async isDepositApproved(depositId) {
    const state = await this.getDepositApprovalState(depositId);
    return state.aggregated;
  }

  async getAdminApprovalRow(depositId, adminId, role = null) {
    const roleFilter = role ? ' AND role = ?' : '';
    const params = role
      ? [Number(depositId), Number(adminId), role]
      : [Number(depositId), Number(adminId)];
    const [rows] = await db.execute(
      `SELECT * FROM tbl_deposit_approval
       WHERE deposit_id = ? AND admin_id = ?${roleFilter}
       ORDER BY id DESC
       LIMIT 1`,
      params
    );
    return rows[0] || null;
  }

  async getActiveDelegatedApprovalGrant(adminId, permissionId) {
    const [rows] = await db.execute(
      `SELECT g.id
         FROM tbl_deposit_super_approval_grant g
         INNER JOIN tbl_admin_permissions ap
           ON ap.admin_id = g.admin_id
          AND ap.permission_id = g.permission_id
        WHERE g.admin_id = ?
          AND g.permission_id = ?
          AND g.revoked_at IS NULL
        ORDER BY g.granted_at DESC
        LIMIT 1`,
      [Number(adminId), Number(permissionId)]
    );
    return rows[0] || null;
  }

  async updateDepositVerified(depositId, verified, adminId) {
    const [result] = await db.execute(
      `UPDATE tbl_deposit_list
       SET verified = ?, admin_id = ?
       WHERE id = ?`,
      [verified, Number(adminId), Number(depositId)]
    );
    return result.affectedRows > 0;
  }

  async getAdminName(adminId) {
    const [rows] = await db.execute(
      `SELECT name FROM tbl_admin WHERE id = ?`,
      [Number(adminId)]
    );
    return rows[0]?.name || null;
  }
}

module.exports = new DepositModel();
