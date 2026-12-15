const db = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');
const { PAYMENT_ID_COLUMNS, realPaymentValueSql, isRealPaymentValue } = require('../utils/paymentIdentifiers');
const bcrypt = require("bcrypt");
const { getBounds, categoryExpression, neverPlayedCondition } = require('../utils/trackUsersSql');
const AppError = require("../errors/AppError");

// Two saved accounts count as "sharing a payment detail" when they hold the same
// value in the same field and that value is a real one (placeholders such as
// "0000000000" or "Not available" are ignored -- see utils/paymentIdentifiers.js).
const SHARED_PAYMENT_JOIN_SQL = PAYMENT_ID_COLUMNS
  .map((col) => `(${realPaymentValueSql(col, `ua1.${col}`)} AND ua2.${col} = ua1.${col})`)
  .join("\n                OR ");

class RegisterUserModel {
  async getBlockedIps() {
    try {
      const query = `
        SELECT ip_address
        FROM tbl_registration
        WHERE ip_status = '0'
      `;

      const [rows] = await db.query(query);

      const ipAddresses = rows
        .map((row) => row.ip_address)
        .filter((ip) => ip !== null && ip !== undefined && ip !== "");

      return ipAddresses;
    } catch (error) {
      console.error("RegisterUser Model getBlockedIps Query Error =>", error);
      throw error;
    }
  }

  async getDuplicateIps() {
    try {
      const query = `
        SELECT ip_address, COUNT(*) AS count
        FROM tbl_registration
        WHERE ip_address IS NOT NULL AND ip_address != ''
        GROUP BY ip_address
        HAVING count > 1
        ORDER BY count DESC
      `;

      const [rows] = await db.query(query);

      const ipAddresses = rows.map(
        (row) => `${row.ip_address} (${row.count} times);`
      );

      const joinedString = ipAddresses.join(" ");

      return {
        formatted: ipAddresses,
        joinedString: joinedString,
        details: rows.map((row) => ({
          ip_address: row.ip_address,
          count: Number(row.count),
        })),
      };
    } catch (error) {
      console.error("RegisterUser Model getDuplicateIps Query Error =>", error);
      throw error;
    }
  }

  async getRegisteredUsersList(filters) {
    try {
      const {
        page = 1,
        limit = 50,
        by_user,
        userId,
        by_ip_address,
        ipAddress,
        source,
        trafficSource,
        day_type,
        dayType,
        ddate,
        from_date,
        fromDate,
        to_date,
        toDate,
        by_account_number,
        account_number,
        accountNumber,
        track_category,
        trackCategory,
        never_played_30d,
        neverPlayed30d,
      } = filters;

      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.max(1, Number(limit) || 10);
      const offset = (pageNum - 1) * limitNum;

      const filterUserId = by_user || userId;
      const filterIpAddress = by_ip_address || ipAddress;
      const filterSource = source || trafficSource;
      const filterDayType = day_type || dayType;
      const filterDdate = ddate;
      const filterFromDate = from_date || fromDate;
      const filterToDate = to_date || toDate;
      const filterAccountNumber = by_account_number || account_number || accountNumber;

      let whereCondition = " WHERE 1=1 ";
      const values = [];

      if (filterUserId) {
        whereCondition += " AND id = ? ";
        values.push(filterUserId);
      }

      if (filterIpAddress) {
        whereCondition += " AND ip_address LIKE ? ";
        values.push(`%${filterIpAddress}%`);
      }

      if (filterAccountNumber) {
        whereCondition += " AND (EXISTS (SELECT 1 FROM tbl_user_account ua WHERE ua.user_id = tbl_registration.id AND ua.account_number LIKE ?) OR EXISTS (SELECT 1 FROM tbl_withdrawal w WHERE w.user_id = tbl_registration.id AND w.account_number LIKE ?)) ";
        values.push(`%${filterAccountNumber}%`, `%${filterAccountNumber}%`);
      }

      if (filterSource) {
        whereCondition += " AND traffic_source = ? ";
        values.push(filterSource);
      }

      if (filterDayType === "1" && filterDdate) {
        whereCondition += " AND DATE(created) = ? ";
        values.push(filterDdate);
      } else if (filterDayType === "2" && filterFromDate && filterToDate) {
        whereCondition += " AND DATE(created) >= ? AND DATE(created) <= ? ";
        values.push(filterFromDate, filterToDate);
      }

      // Track Users filters. They use the very same SQL as the Track Users dashboard counts
      // (utils/trackUsersSql.js), so a card's number and the list behind it always agree.
      const filterTrackCategory = track_category || trackCategory;
      const filterNeverPlayed = [never_played_30d, neverPlayed30d].some((v) => v === true || v === 1 || v === "1" || v === "true");
      const trackBounds = getBounds();
      if (filterTrackCategory) {
        const expr = categoryExpression(trackBounds);
        whereCondition += ` AND ${expr.sql} = ? `;
        values.push(...expr.params, filterTrackCategory);
      }
      if (filterNeverPlayed) {
        const cond = neverPlayedCondition(trackBounds);
        whereCondition += ` AND ${cond.sql} `;
        values.push(...cond.params);
      }

      // The unfiltered list only ever shows the 50 latest users (existing behaviour). A Track Users filter
      // returns the real, complete group, otherwise "Active - 3,066 users" could not show its 3,066 users.
      const hasTrackFilter = Boolean(filterTrackCategory || filterNeverPlayed);
      const rowCap = hasTrackFilter ? Number.MAX_SAFE_INTEGER : 50;

      // Total count query (capped at max 50 latest records, unless a Track Users filter is active)
      const countQuery = `
        SELECT COUNT(*) AS totalRecords
        FROM tbl_registration
        ${whereCondition}
      `;
      const [countRows] = await db.query(countQuery, values);
      const rawTotal = Number(countRows[0]?.totalRecords || 0);
      const totalRecords = Math.min(rawTotal, rowCap);

      let rows = [];
      if (offset < rowCap) {
        const fetchLimit = Math.min(limitNum, rowCap - offset);
        const dataQuery = `
          SELECT
            first_name,
            last_name,
            email,
            phone,
            traffic_source,
            id,
            status,
            created,
            isRefer_to,
            referral_code,
            ip_address,
            ip_status,
            (
              SELECT MAX(
                CASE WHEN (SELECT status FROM tbl_registration WHERE id = ua2.user_id LIMIT 1) = 0 THEN 2 ELSE 1 END
              )
              FROM tbl_user_account ua1
              JOIN tbl_user_account ua2 ON (
                ${SHARED_PAYMENT_JOIN_SQL}
              )
              WHERE ua1.user_id = tbl_registration.id
                AND ua2.user_id != tbl_registration.id
            ) AS duplicate_flag
          FROM tbl_registration
          ${whereCondition}
          ORDER BY id DESC
          LIMIT ? OFFSET ?
        `;

        const [queryRows] = await db.query(dataQuery, [...values, fetchLimit, offset]);
        rows = queryRows;
      }

      return {
        rows,
        pagination: {
          currentPage: pageNum,
          perPage: limitNum,
          totalRecords,
          totalPages: Math.ceil(totalRecords / limitNum),
        },
      };
    } catch (error) {
      console.error("RegisterUser Model getRegisteredUsersList Error =>", error);
      throw error;
    }
  }

  async getDuplicateUsers(userId) {
    try {
      const [userAccounts] = await db.query(
        `SELECT account_number, upi_id, phone_pay, g_pay, paytm
         FROM tbl_user_account
         WHERE user_id = ?`,
        [userId]
      );

      if (userAccounts.length === 0) return [];

      const conditions = [];
      const params = [];

      for (const acc of userAccounts) {
        const fields = { account_number: acc.account_number, upi_id: acc.upi_id, phone_pay: acc.phone_pay, g_pay: acc.g_pay, paytm: acc.paytm };
        for (const [col, val] of Object.entries(fields)) {
          if (isRealPaymentValue(col, val)) {
            conditions.push(`ua.${col} = ?`);
            params.push(val);
          }
        }
      }

      if (conditions.length === 0) return [];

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
        [userId, ...params]
      );

      return rows;
    } catch (error) {
      console.error("RegisterUser Model getDuplicateUsers Error =>", error);
      throw error;
    }
  }

  async getTrafficSources() {
    try {
      const query = `
        SELECT DISTINCT traffic_source
        FROM tbl_registration
        WHERE traffic_source IS NOT NULL AND traffic_source != ''
        ORDER BY traffic_source ASC
      `;
      const [rows] = await db.query(query);
      return rows.map((r) => r.traffic_source);
    } catch (error) {
      console.error("RegisterUser Model getTrafficSources Error =>", error);
      throw error;
    }
  }

  async suggestIpAddresses(searchQuery) {
    try {
      const query = `
        SELECT DISTINCT ip_address
        FROM tbl_registration
        WHERE ip_address LIKE ?
        LIMIT 20
      `;
      const [rows] = await db.query(query, [`%${searchQuery}%`]);
      return rows.map((r) => r.ip_address).filter(Boolean);
    } catch (error) {
      console.error("RegisterUser Model suggestIpAddresses Error =>", error);
      throw error;
    }
  }

  async toggleBlockIp({ id, ip_address, ip_status }) {
    try {
      let targetIpStatus = ip_status;

      if (targetIpStatus === undefined || targetIpStatus === null || targetIpStatus === "") {
        const whereClause = ip_address ? "WHERE ip_address = ?" : "WHERE id = ?";
        const whereParam = ip_address || id;

        const [current] = await db.query(
          `SELECT ip_status FROM tbl_registration ${whereClause} LIMIT 1`,
          [whereParam]
        );

        if (current.length > 0) {
          targetIpStatus = String(current[0].ip_status) === "1" ? "0" : "1";
        } else {
          targetIpStatus = "0";
        }
      }

      // Try updating with ip_modified first, fallback if ip_modified column does not exist
      try {
        const updateQueryWithModified = ip_address
          ? "UPDATE tbl_registration SET ip_status = ?, ip_modified = ? WHERE ip_address = ?"
          : "UPDATE tbl_registration SET ip_status = ?, ip_modified = ? WHERE id = ?";

        const [result] = await db.query(updateQueryWithModified, [targetIpStatus, getISTTime(), ip_address || id]);
        return {
          success: result.affectedRows > 0,
          ip_status: targetIpStatus,
        };
      } catch (err) {
        const updateQuery = ip_address
          ? "UPDATE tbl_registration SET ip_status = ? WHERE ip_address = ?"
          : "UPDATE tbl_registration SET ip_status = ? WHERE id = ?";

        const [result] = await db.query(updateQuery, [targetIpStatus, ip_address || id]);
        return {
          success: result.affectedRows > 0,
          ip_status: targetIpStatus,
        };
      }
    } catch (error) {
      console.error("RegisterUser Model toggleBlockIp Error =>", error);
      throw error;
    }
  }

  async updateUserStatus({ id, status }) {
    try {
      let targetStatus = status;

      if (targetStatus === undefined || targetStatus === null || targetStatus === "") {
        const [current] = await db.query(
          "SELECT status FROM tbl_registration WHERE id = ?",
          [id]
        );
        if (current.length > 0) {
          targetStatus = current[0].status == 1 ? 0 : 1;
        } else {
          targetStatus = 0;
        }
      }

      const query = "UPDATE tbl_registration SET status = ? WHERE id = ?";
      const [result] = await db.query(query, [targetStatus, id]);
      return { success: result.affectedRows > 0, status: Number(targetStatus) };
    } catch (error) {
      console.error("RegisterUser Model updateUserStatus Error =>", error);
      throw error;
    }
  }

  // One row in tbl_user_email_pwd_log (change_type 'password') for a password an admin set: which user, which admin
  // and from which IP, and when. The password itself is never stored, not even its hash. A problem here never
  // undoes the password change. (Table from sql/20261201-user-email-pwd-log.sql in the user API.)
  async logAdminPasswordChange({ userId, adminId, ip }) {
    try {
      let adminName = null;
      if (adminId) {
        const [admins] = await db.query("SELECT name, user_name FROM tbl_admin WHERE id = ? LIMIT 1", [adminId]);
        adminName = String(admins[0]?.name || admins[0]?.user_name || "").slice(0, 100) || null;
      }
      await db.query(
        `INSERT INTO tbl_user_email_pwd_log (user_id, change_type, old_email, new_email, changed_by, admin_id, admin_name, ip_address, created_at)
         VALUES (?, 'password', NULL, NULL, 'admin', ?, ?, ?, ?)`,
        [userId, adminId || null, adminName, ip || null, getISTTime()]
      );
    } catch (logError) {
      console.error("RegisterUser Model logAdminPasswordChange Error =>", logError);
    }
  }

  async changeUserPassword({ userId, newPassword, adminId = null, ip = null }) {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const query = "UPDATE tbl_registration SET password = ? WHERE id = ?";
      const [result] = await db.query(query, [hashedPassword, userId]);
      const success = result.affectedRows > 0;

      if (success) {
        // The previous password may be known to someone else: log the user out everywhere and
        // stop trusting every browser, so the next login must pass the new-device email OTP.
        await db.query(
          "UPDATE tbl_registration SET session_token = NULL, refresh_token = NULL WHERE id = ?",
          [userId]
        );
        // The password is only temporary: the user must choose their own at the next login.
        // (Column from migrations/20261128-must-change-password.sql; without it this is skipped.)
        try {
          await db.query("UPDATE tbl_registration SET must_change_password = 1 WHERE id = ?", [userId]);
        } catch (flagError) {
          if (flagError.code !== "ER_BAD_FIELD_ERROR") throw flagError;
          console.warn("must_change_password column is missing: run migrations/20261128-must-change-password.sql");
        }
        try {
          await db.query("DELETE FROM tbl_user_trusted_device WHERE user_id = ?", [userId]);
          await db.query("DELETE FROM tbl_login_challenge WHERE user_id = ?", [userId]);
        } catch (clearError) {
          // The tables only exist after sql/20261123-new-device-login-otp.sql has been run.
          if (clearError.code !== "ER_NO_SUCH_TABLE") throw clearError;
        }
        await this.logAdminPasswordChange({ userId, adminId, ip });
      }

      return {
        success,
        message: success
          ? "Password updated. The user is logged out and must choose a new password at the next login."
          : "Failed to update password",
      };
    } catch (error) {
      console.error("RegisterUser Model changeUserPassword Error =>", error);
      throw error;
    }
  }

  // Admin sets a user's email without a code. One transaction: new email, audit row, logout everywhere.
  // Afterwards (best effort) the user's trusted devices / pending login challenges / pending email
  // verifications are cleared so the next login must pass the OTP check again.
  async changeUserEmail({ userId, email, adminId, ip }) {
    const conn = await db.getConnection();
    let oldEmail = null;
    try {
      await conn.beginTransaction();

      const [users] = await conn.query("SELECT id, email FROM tbl_registration WHERE id = ? FOR UPDATE", [userId]);
      if (!users.length) throw new AppError("User not found", 404);
      oldEmail = users[0].email || null;

      const [dupes] = await conn.query(
        "SELECT id FROM tbl_registration WHERE LOWER(email) = ? AND id <> ? LIMIT 1",
        [email, userId]
      );
      if (dupes.length) throw new AppError("This email is already used by another user", 409);

      if (oldEmail && String(oldEmail).trim().toLowerCase() === email) {
        throw new AppError("The new email is the same as the current email", 400);
      }

      const [admins] = await conn.query("SELECT name, user_name FROM tbl_admin WHERE id = ? LIMIT 1", [adminId]);
      const adminName = String(admins[0]?.name || admins[0]?.user_name || "").slice(0, 100) || null;

      await conn.query(
        "UPDATE tbl_registration SET email = ?, session_token = NULL, refresh_token = NULL WHERE id = ?",
        [email, userId]
      );
      await conn.query(
        `INSERT INTO tbl_user_email_pwd_log (user_id, change_type, old_email, new_email, changed_by, admin_id, admin_name, ip_address, created_at)
         VALUES (?, 'email', ?, ?, 'admin', ?, ?, ?, ?)`,
        [userId, oldEmail, email, adminId, adminName, ip || null, getISTTime()]
      );

      await conn.commit();
    } catch (error) {
      try { await conn.rollback(); } catch (_) { /* ignore */ }
      if (error.code === "ER_DUP_ENTRY") {
        throw new AppError("This email is already used by another user", 409);
      }
      console.error("RegisterUser Model changeUserEmail Error =>", error);
      throw error;
    } finally {
      conn.release();
    }

    // Pending email-setup codes live in otp_verified (purpose 'email_setup'), next to the other OTP codes.
    for (const [table, extra] of [["tbl_user_trusted_device", ""], ["tbl_login_challenge", ""], ["otp_verified", " AND purpose = 'email_setup'"]]) {
      try {
        await db.query(`DELETE FROM ${table} WHERE user_id = ?${extra}`, [userId]);
      } catch (clearError) {
        if (clearError.code !== "ER_NO_SUCH_TABLE") {
          console.error(`RegisterUser Model changeUserEmail: clearing ${table} failed =>`, clearError);
        }
      }
    }

    return { message: "Email updated. The user was logged out from all devices.", data: { user_id: userId, old_email: oldEmail, new_email: email } };
  }

  // Super Admin only (checked in the route). Lets the user make a newly added account primary now instead of
  // after 24 hours. Only an account that is still waiting is changed; who did it is kept on the account.
  async allowPrimaryAccount({ acId, adminId }) {
    if (!Number.isInteger(acId) || acId <= 0) {
      throw new AppError("A valid account id is required", 400);
    }
    let result;
    try {
      [result] = await db.query(
        `UPDATE tbl_user_account
         SET primary_allowed_at = NOW(), primary_unlocked_by = ?
         WHERE ac_id = ? AND primary_allowed_at > NOW()`,
        [adminId, acId]
      );
    } catch (error) {
      if (error.code === "ER_BAD_FIELD_ERROR") {
        throw new AppError("Run migrations/20261129-primary-account-lock.sql first", 500);
      }
      throw error;
    }
    if (result.affectedRows !== 1) {
      throw new AppError("This account is not waiting to be made primary", 400);
    }
    return { message: "The user can now make this account primary.", data: { ac_id: acId, unlocked_by: adminId } };
  }

  async getUserAccountData(uid) {
    try {
      const query = `
        SELECT *
        FROM tbl_user_account
        WHERE user_id = ?
        ORDER BY ac_id DESC
        LIMIT 1
      `;
      const [rows] = await db.query(query, [uid]);

      if (rows.length === 0) {
        return null;
      }

      return rows[0];
    } catch (error) {
      console.error("RegisterUser Model getUserAccountData Error =>", error);
      throw error;
    }
  }

  async getPrimaryAccountDetails(id) {
    try {
      const query = `
        SELECT *
        FROM tbl_user_account
        WHERE user_id = ? AND primary_account = 1
        LIMIT 1
      `;
      const [rows] = await db.query(query, [id]);

      if (rows.length === 0) {
        return null;
      }

      return rows[0];
    } catch (error) {
      console.error("RegisterUser Model getPrimaryAccountDetails Error =>", error);
      throw error;
    }
  }

  async getAccountHistory(userId) {
    try {
      // primary_locked_minutes: how long a newly added account still cannot be made primary (null = it can).
      // The column comes from migrations/20261129-primary-account-lock.sql; without it the plain list is returned.
      try {
        const [rows] = await db.query(
          `SELECT *,
                  IF(primary_allowed_at > NOW(), CEIL(TIMESTAMPDIFF(SECOND, NOW(), primary_allowed_at) / 60), NULL) AS primary_locked_minutes
           FROM tbl_user_account
           WHERE user_id = ?
           ORDER BY ac_id DESC`,
          [userId]
        );
        return rows;
      } catch (columnError) {
        if (columnError.code !== "ER_BAD_FIELD_ERROR") throw columnError;
      }
      const query = `
        SELECT *
        FROM tbl_user_account
        WHERE user_id = ?
        ORDER BY ac_id DESC
      `;
      const [rows] = await db.query(query, [userId]);
      return rows;
    } catch (error) {
      console.error("RegisterUser Model getAccountHistory Error =>", error);
      throw error;
    }
  }

  async getUserWalletHistory({ userId, page = 1, limit = 50 }) {
    try {
      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.max(1, Number(limit) || 50);
      const offset = (pageNum - 1) * limitNum;

      const countQuery = `
        SELECT COUNT(*) AS total
        FROM tbl_transaction_history
        WHERE user_id = ?
      `;
      const [countRows] = await db.query(countQuery, [userId]);
      const totalRecords = Number(countRows[0]?.total || 0);

      const query = `
        SELECT
          transaction_id,
          d_w_id,
          bet_id,
          win_id,
          match_id,
          credit_amount,
          debit_amount,
          total_amount,
          type,
          t_status,
          DATE_FORMAT(transaction_date, '%Y-%m-%d %H:%i:%s') AS transaction_date,
          cancel_charge
        FROM tbl_transaction_history
        WHERE user_id = ?
        ORDER BY trans_id DESC
        LIMIT ? OFFSET ?
      `;
      const [rows] = await db.query(query, [userId, limitNum, offset]);

      return {
        rows,
        pagination: {
          currentPage: pageNum,
          perPage: limitNum,
          totalRecords,
          totalPages: Math.ceil(totalRecords / limitNum),
        },
      };
    } catch (error) {
      console.error("RegisterUser Model getUserWalletHistory Error =>", error);
      throw error;
    }
  }

  async getUserBonusHistory({ userId, page = 1, limit = 50 }) {
    try {
      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.max(1, Number(limit) || 50);
      const offset = (pageNum - 1) * limitNum;

      const countQuery = `
        SELECT COUNT(*) AS total
        FROM tbl_bonus_history b
        WHERE b.user_id = ?
      `;
      const [countRows] = await db.query(countQuery, [userId]);
      const totalRecords = Number(countRows[0]?.total || 0);

      const query = `
        SELECT b.*
        FROM tbl_bonus_history b
        WHERE b.user_id = ?
        ORDER BY b.bonus_id DESC
        LIMIT ? OFFSET ?
      `;
      const [rows] = await db.query(query, [userId, limitNum, offset]);

      return {
        rows,
        pagination: {
          currentPage: pageNum,
          perPage: limitNum,
          totalRecords,
          totalPages: Math.ceil(totalRecords / limitNum),
        },
      };
    } catch (error) {
      console.error("RegisterUser Model getUserBonusHistory Error =>", error);
      throw error;
    }
  }

  async getReferralHistory(uid) {
    try {
      const userQuery = `
        SELECT first_name, last_name
        FROM tbl_registration
        WHERE id = ?
      `;
      const [userRows] = await db.query(userQuery, [uid]);
      const user = userRows[0] || null;

      const sumQuery = `
        SELECT COALESCE(SUM(referal_amount), 0) AS total_referral_amount
        FROM tbl_referral_history
        WHERE referto_uid = ?
      `;
      const [sumRows] = await db.query(sumQuery, [uid]);
      const totalReferralAmount = Number(sumRows[0]?.total_referral_amount || 0);

      const listQuery = `
        SELECT u.first_name, u.last_name, r.referal_amount, r.modified
        FROM tbl_referral_history r
        LEFT JOIN tbl_registration u ON u.id = r.referal_uid
        WHERE r.referto_uid = ?
        ORDER BY r.modified DESC
      `;
      const [rows] = await db.query(listQuery, [uid]);

      return {
        user,
        total_referral_amount: totalReferralAmount,
        referral_list: rows,
      };
    } catch (error) {
      console.error("RegisterUser Model getReferralHistory Error =>", error);
      throw error;
    }
  }
}

module.exports = new RegisterUserModel();
