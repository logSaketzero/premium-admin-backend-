const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

const buildTransferReason = (baseReason, siteName) => {
  const name = String(siteName || '').trim();
  return name ? `${baseReason}(${name})` : baseReason;
};

class MatchIdRequestModel {
  /**
   * Count total pending match ID requests (for pagination).
   *
   * @param {number|null} byUser  - Optional user_id filter
   * @param {number|null} siteId  - Optional site_id filter
   * @returns {Promise<number>}
   */
  async countMatchIdRequests(byUser = null, siteId = null) {
    try {
      let query = `
        SELECT COUNT(*) AS total
        FROM tbl_match_id_reqs r
        WHERE r.status = 'pending'
      `;

      const params = [];

      if (byUser) {
        query += " AND r.user_id = ?";
        params.push(Number(byUser));
      }

      if (siteId) {
        query += " AND r.site_id = ?";
        params.push(Number(siteId));
      }

      const [rows] = await pool.query(query, params);
      return rows[0]?.total || 0;
    } catch (error) {
      console.error("MatchIdRequestModel.countMatchIdRequests Error =>", error);
      throw error;
    }
  }

  /**
   * Fetch pending match ID requests with site, user, and transfer info.
   * Supports pagination via LIMIT/OFFSET.
   *
   * @param {Object} options
   * @param {number|null} options.byUser  - Optional user_id filter
   * @param {number|null} options.siteId  - Optional site_id filter
   * @param {number}      options.limit   - Records per page
   * @param {number}      options.offset  - Records to skip
   * @returns {Promise<Array>}
   */
  async getMatchIdRequests({ byUser = null, siteId = null, limit = 10, offset = 0 }) {
    try {
      let query = `
        SELECT
          r.*,
          s.site_name,
          s.site_link,
          DATE_FORMAT(r.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
          DATE_FORMAT(r.updated_at, '%Y-%m-%d %H:%i:%s') AS updated_at,
          u.first_name,
          u.last_name,
          u.phone,
          tr.id AS transfer_id
        FROM tbl_match_id_reqs r
        LEFT JOIN tbl_demo_sites s
          ON s.id = r.site_id AND s.is_deleted = 0
        LEFT JOIN tbl_registration u
          ON u.id = r.user_id
        LEFT JOIN tbl_transfer_requests tr
          ON tr.match_id_req_id = r.id AND tr.status = 'pending'
        WHERE r.status = 'pending'
      `;

      const params = [];

      // User filter
      if (byUser) {
        query += " AND r.user_id = ?";
        params.push(Number(byUser));
      }

      // Site filter
      if (siteId) {
        query += " AND r.site_id = ?";
        params.push(Number(siteId));
      }

      query += " ORDER BY r.id DESC LIMIT ? OFFSET ?";
      params.push(limit, offset);

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      console.error("MatchIdRequestModel.getMatchIdRequests Error =>", error);
      throw error;
    }
  }

  /**
   * Fetch a single match ID request by its ID.
   *
   * @param {number} id - Match ID request ID
   * @returns {Promise<Object|null>}
   */
  async getMatchIdReqById(id) {
    try {
      const [rows] = await pool.query(
        "SELECT * FROM tbl_match_id_reqs WHERE id = ? LIMIT 1",
        [Number(id)]
      );
      return rows[0] || null;
    } catch (error) {
      console.error("MatchIdRequestModel.getMatchIdReqById Error =>", error);
      throw error;
    }
  }

  /**
   * Cancel (reject) a match ID request inside a transaction.
   * Updates tbl_match_id_reqs AND tbl_transfer_requests.
   *
   * @param {Object} options
   * @param {number} options.id        - Match ID request ID
   * @param {number} options.adminId   - Admin performing the rejection
   * @param {string} options.reason    - Rejection reason
   * @param {Object} options.matchReq  - The fetched match request row
   * @returns {Promise<boolean>}
   */
  async cancelMatchIdReq({ id, adminId, reason, matchReq }) {
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      // Update tbl_match_id_reqs
      await conn.query(
        `UPDATE tbl_match_id_reqs
         SET status           = 'rejected',
             rejection_reason = ?,
             admin_id         = ?,
             updated_at       = ?
         WHERE id = ?`,
        [reason, adminId, getISTTime(), id]
      );

      // Update tbl_transfer_requests
      await conn.query(
        `UPDATE tbl_transfer_requests
         SET status           = 'rejected',
             rejection_reason = ?,
             admin_id         = ?,
             updated_at       = ?
         WHERE match_id_req_id = ?
           AND user_id         = ?
           AND site_id         = ?`,
        [reason, adminId, getISTTime(), id, matchReq.user_id, matchReq.site_id]
      );

      await conn.commit();
      return true;
    } catch (error) {
      await conn.rollback();
      console.error("MatchIdRequestModel.cancelMatchIdReq Error =>", error);
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * Get the pending transfer request linked to a match ID request.
   *
   * @param {number} reqId   - match_id_req_id
   * @param {number} userId  - user_id
   * @returns {Promise<Object|null>}
   */
  async getPendingTransferRequest(reqId, userId) {
    try {
      const [rows] = await pool.query(
        `SELECT * FROM tbl_transfer_requests
         WHERE match_id_req_id = ? AND user_id = ? AND status = 'pending'
         LIMIT 1`,
        [Number(reqId), Number(userId)]
      );
      return rows[0] || null;
    } catch (error) {
      console.error("MatchIdRequestModel.getPendingTransferRequest Error =>", error);
      throw error;
    }
  }

  /**
   * Approve a match ID request inside a transaction.
   *
   * Flow:
   * 1. Update tbl_match_id_reqs → approved
   * 2. Insert into tbl_user_match_ids
   * 3. If a pending transfer exists:
   *    a. Read wallet balance (SELECT … FOR UPDATE)
   *    b. Validate sufficient balance
   *    c. Insert tbl_with_dep (debit)
   *    d. Insert tbl_transaction_history
   *    e. Update tbl_transfer_requests → approved
   *
   * @param {Object} options
   * @returns {Promise<{success:boolean, message?:string}>}
   */
  async approveMatchIdReq({ reqId, adminId, matchUsername, matchPassword, req, transfer }) {
    const conn = await pool.getConnection();

    try {
      await conn.beginTransaction();

      /* ===== 1. Approve the match ID request ===== */
      await conn.query(
        `UPDATE tbl_match_id_reqs
         SET status     = 'approved',
             admin_id   = ?,
             updated_at = ?
         WHERE id = ?`,
        [adminId, getISTTime(), reqId]
      );

      /* ===== 2. Insert user match ID ===== */
      await conn.query(
        `INSERT INTO tbl_user_match_ids
           (user_id, site_id, match_id_req_id, match_username, match_password, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [req.user_id, req.site_id, reqId, matchUsername, matchPassword, getISTTime()]
      );

      /* ===== 3. Wallet + Transfer flow ===== */
      if (transfer) {
        const userId = transfer.user_id;
        const amount = parseFloat(transfer.amount);
        const [[siteRow]] = await conn.query(
          'SELECT site_name FROM tbl_demo_sites WHERE id = ? AND is_deleted = 0 LIMIT 1',
          [req.site_id]
        );
        const siteName = siteRow?.site_name || '';

        // Lock user row to prevent concurrent balance mutations
        await conn.query(
          "SELECT id FROM tbl_registration WHERE id = ? FOR UPDATE",
          [userId]
        );

        // Get current wallet balance
        const [[balRow]] = await conn.query(
          "SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1",
          [userId]
        );
        const walletBal = balRow ? Number(balRow.total_amount) : 0;

        // Check sufficient balance
        if (walletBal < amount) {
          await conn.rollback();
          return { success: false, message: "Insufficient Wallet Balance!" };
        }

        const newBalance = Number((walletBal - amount).toFixed(2));
        const reasonText = buildTransferReason('TRANSFER FROM APP TO ID', siteName);

        // Insert into tbl_with_dep
        const [withDepResult] = await conn.query(
          `INSERT INTO tbl_with_dep
             (method, user_id, amount, trans_type, userBy, reasons, created_date)
           VALUES (3, ?, ?, 1, ?, ?, ?)`,
          [userId, amount, adminId, reasonText, getISTTime()]
        );
        const withDepId = withDepResult.insertId;

        // Insert into tbl_transaction_history
        const [transResult] = await conn.query(
          `INSERT INTO tbl_transaction_history
             (d_w_id, user_id, debit_amount, total_amount, type, t_status, transaction_date, userBy, transfer_by)
           VALUES (?, ?, ?, ?, 'Debit', 'Withdrawal by Admin', ?, ?, 3)`,
          [withDepId, userId, amount, newBalance, getISTTime(), adminId]
        );
        const transId = transResult.insertId;

        // Update tbl_transfer_requests → approved
        await conn.query(
          `UPDATE tbl_transfer_requests
           SET trans_id   = ?,
               status     = 'approved',
               admin_id   = ?,
               updated_at = ?
           WHERE id = ?`,
          [transId, adminId, getISTTime(), transfer.id]
        );
      }

      await conn.commit();
      return { success: true };
    } catch (error) {
      await conn.rollback();
      console.error("MatchIdRequestModel.approveMatchIdReq Error =>", error);
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * Fetch a transfer request by its ID.
   *
   * @param {number} transferId
   * @returns {Promise<Object|null>}
   */
  async getTransferById(transferId) {
    try {
      const [rows] = await pool.query(
        "SELECT * FROM tbl_transfer_requests WHERE id = ? LIMIT 1",
        [Number(transferId)]
      );
      return rows[0] || null;
    } catch (error) {
      console.error("MatchIdRequestModel.getTransferById Error =>", error);
      throw error;
    }
  }

  /**
   * Get the wallet balance for a user (latest total_amount from tbl_transaction_history).
   *
   * @param {number} userId
   * @returns {Promise<number>}
   */
  async getWalletBalance(userId) {
    try {
      const [rows] = await pool.query(
        "SELECT total_amount FROM tbl_transaction_history WHERE user_id = ? ORDER BY trans_id DESC LIMIT 1",
        [Number(userId)]
      );
      return rows.length ? Number(rows[0].total_amount) : 0;
    } catch (error) {
      console.error("MatchIdRequestModel.getWalletBalance Error =>", error);
      throw error;
    }
  }

  /**
   * Check deposit risk — look at last N deposits for fake_deposit = 1.
   * Limit depends on transfer_mode:
   *   app_to_id → 2, id_to_app → 5, default → 3
   *
   * @param {number} userId
   * @param {string} transferMode
   * @returns {Promise<boolean>} true if risk found
   */
  async checkDepositRisk(userId, transferMode) {
    try {
      let limit = 3; // default fallback
      if (transferMode === "id_to_app") {
        limit = 5;
      } else if (transferMode === "app_to_id") {
        limit = 2;
      }

      const [rows] = await pool.query(
        `SELECT COUNT(*) AS risk_count
         FROM (
           SELECT verified, fake_deposit
           FROM tbl_deposit_list
           WHERE user_id = ?
           ORDER BY id DESC
           LIMIT ?
         ) AS recent_deposits
         WHERE fake_deposit = 1`,
        [Number(userId), limit]
      );

      return (rows[0]?.risk_count || 0) > 0;
    } catch (error) {
      console.error("MatchIdRequestModel.checkDepositRisk Error =>", error);
      throw error;
    }
  }

  /**
   * Mark a match ID request and its transfer request as in_process = 1.
   *
   * @param {number|null} reqId
   * @param {number|null} transferId
   */
  async markInProcess(reqId, transferId) {
    try {
      // The transfer is taken only while it is still pending: if the user cancelled in the meantime this touches
      // nothing and the caller is told (the user's own cancel locks the same row, so exactly one of the two wins).
      if (transferId) {
        const [res] = await pool.query(
          "UPDATE tbl_transfer_requests SET in_process = 1, updated_at = ? WHERE id = ? AND status = 'pending'",
          [getISTTime(), Number(transferId)]
        );
        if (!res.affectedRows) return false;
      }

      if (reqId) {
        await pool.query(
          "UPDATE tbl_match_id_reqs SET in_process = 1, updated_at = ? WHERE id = ? AND status = 'pending'",
          [getISTTime(), Number(reqId)]
        );
      }
      return true;
    } catch (error) {
      console.error("MatchIdRequestModel.markInProcess Error =>", error);
      throw error;
    }
  }

  /**
   * Give a request back to the user: the admin closed the approve pop-up without deciding, so the user may cancel again.
   * Only a request that is still pending is touched.
   */
  async releaseInProcess(transferId) {
    const now = getISTTime();
    // The linked Match ID request first (the subselect needs the transfer to still be pending), then the transfer itself.
    await pool.query(
      "UPDATE tbl_match_id_reqs SET in_process = 0, updated_at = ? WHERE in_process = 1 AND id = (SELECT match_id_req_id FROM tbl_transfer_requests WHERE id = ? AND status = 'pending')",
      [now, Number(transferId)]
    );
    const [res] = await pool.query(
      "UPDATE tbl_transfer_requests SET in_process = 0, updated_at = ? WHERE id = ? AND status = 'pending' AND in_process = 1",
      [now, Number(transferId)]
    );
    return res.affectedRows > 0;
  }
}

module.exports = new MatchIdRequestModel();
