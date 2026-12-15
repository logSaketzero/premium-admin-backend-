const pool = require("../config/database");
const AppError = require("../errors/AppError");
const { getISTTime } = require('../utils/timeHelper');
const moment = require("moment-timezone");

const buildTransferReason = (baseReason, siteName) => {
  const name = String(siteName || '').trim();
  return name ? `${baseReason}(${name})` : baseReason;
};

/*
| match_username on a transfer request: the username of the Match ID linked to
| the request (umi, joined on match_id_req_id) when there is one, otherwise the
| user's most recent Match ID on the same site -- the same user + site lookup
| the legacy CI3 admin, Transfer History and Wallet Report use. Most requests
| carry no match_id_req_id (it is only set on the first transfer after a Match
| ID request), so the request-id link alone left the username blank.
|
| has_match_user_id deliberately stays tied to the request's own Match ID row:
| the red "Match ID not created yet" row state and the approval check in
| transferRequestService depend on that.
*/
class TransferRequestModel {
  /**
   * Count total pending transfer requests (for pagination).
   *
   * @param {number|null} byUser  - Optional user_id filter
   * @param {number|null} siteId  - Optional site_id filter
   * @returns {Promise<number>}
   */
  async countTransferRequests(byUser = null, siteId = null) {
    try {
      let query = `
        SELECT COUNT(*) AS total
        FROM tbl_transfer_requests tr
        WHERE tr.status = 'pending'
      `;

      const params = [];

      if (byUser) {
        query += " AND tr.user_id = ?";
        params.push(Number(byUser));
      }

      if (siteId) {
        query += " AND tr.site_id = ?";
        params.push(Number(siteId));
      }

      const [rows] = await pool.query(query, params);
      return rows[0]?.total || 0;
    } catch (error) {
      console.error("TransferRequestModel.countTransferRequests Error =>", error);
      throw error;
    }
  }

  /**
   * Fetch pending transfer requests with user details, site details, and last 5 deposits fake check.
   * Supports pagination via LIMIT/OFFSET.
   *
   * @param {Object} options
   * @param {number|null} options.byUser  - Optional user_id filter
   * @param {number|null} options.siteId  - Optional site_id filter
   * @param {number}      options.limit   - Records per page
   * @param {number}      options.offset  - Records to skip
   * @returns {Promise<Array>}
   */
  async getTransferRequests({ byUser = null, siteId = null, limit = 10, offset = 0 }) {
    try {
      let query = `
        SELECT
          tr.id AS transfer_id,
          tr.match_id_req_id,
          tr.transfer_mode,
          tr.amount,
          tr.status,
          DATE_FORMAT(tr.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
          u.first_name,
          u.last_name,
          u.phone,
          s.site_name,
          s.site_link,
          mr.id AS match_req_id,
          mr.status AS match_req_status,
          IF(umi.id IS NULL, 0, 1) AS has_match_user_id,
          COALESCE(
            umi.match_username,
            (SELECT x.match_username
               FROM tbl_user_match_ids x
              WHERE x.user_id = tr.user_id AND x.site_id = tr.site_id
              ORDER BY x.id DESC
              LIMIT 1)
          ) AS match_username,
          0 AS last_fake_deposit
        FROM tbl_transfer_requests tr
        LEFT JOIN tbl_match_id_reqs mr
          ON mr.id = tr.match_id_req_id
        LEFT JOIN tbl_registration u
          ON u.id = tr.user_id
        LEFT JOIN tbl_demo_sites s
          ON s.id = tr.site_id AND s.is_deleted = 0
        LEFT JOIN tbl_user_match_ids umi
          ON umi.match_id_req_id = tr.match_id_req_id
        WHERE tr.status = 'pending'
      `;

      const params = [];

      // User filter
      if (byUser) {
        query += " AND tr.user_id = ?";
        params.push(Number(byUser));
      }

      // Site filter
      if (siteId) {
        query += " AND tr.site_id = ?";
        params.push(Number(siteId));
      }

      query += " ORDER BY tr.id DESC LIMIT ? OFFSET ?";
      params.push(limit, offset);

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      console.error("TransferRequestModel.getTransferRequests Error =>", error);
      throw error;
    }
  }
  /**
   * Fetch a single transfer request by its ID.
   *
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async getTransferById(id) {
    try {
      const query = `
        SELECT
          tr.id AS transfer_id,
          tr.user_id,
          tr.site_id,
          tr.match_id_req_id,
          tr.transfer_mode,
          tr.amount,
          tr.status,
          DATE_FORMAT(tr.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
          u.first_name,
          u.last_name,
          u.phone,
          s.site_name,
          s.site_link,
          mr.id AS match_req_id,
          mr.status AS match_req_status,
          IF(umi.id IS NULL, 0, 1) AS has_match_user_id,
          COALESCE(
            umi.match_username,
            (SELECT x.match_username
               FROM tbl_user_match_ids x
              WHERE x.user_id = tr.user_id AND x.site_id = tr.site_id
              ORDER BY x.id DESC
              LIMIT 1)
          ) AS match_username,
          0 AS last_fake_deposit
        FROM tbl_transfer_requests tr
        LEFT JOIN tbl_match_id_reqs mr
          ON mr.id = tr.match_id_req_id
        LEFT JOIN tbl_registration u
          ON u.id = tr.user_id
        LEFT JOIN tbl_demo_sites s
          ON s.id = tr.site_id AND s.is_deleted = 0
        LEFT JOIN tbl_user_match_ids umi
          ON umi.match_id_req_id = tr.match_id_req_id
        WHERE tr.id = ?
        LIMIT 1
      `;
      const [rows] = await pool.query(query, [id]);
      return rows[0] || null;
    } catch (error) {
      console.error("TransferRequestModel.getTransferById Error =>", error);
      throw error;
    }
  }

  /**
   * Fetch last 6 support chats for a specific user ordered ASC.
   *
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  async getUserSupportChats(userId) {
    try {
      const query = `
        SELECT * FROM (
          SELECT
            sc.*,
            CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, '')) AS user_name,
            a.name AS admin_name
          FROM tbl_support_chats sc
          LEFT JOIN tbl_registration u ON u.id = sc.user_id
          LEFT JOIN tbl_admin a ON a.id = sc.admin_id
          WHERE sc.user_id = ?
          ORDER BY sc.id DESC
          LIMIT 6
        ) AS last_chats
        ORDER BY id ASC
      `;
      const [rows] = await pool.query(query, [Number(userId)]);
      return rows;
    } catch (error) {
      console.error("TransferRequestModel.getUserSupportChats Error =>", error);
      throw error;
    }
  }

  /**
   * Insert a new support chat message into tbl_support_chats.
   *
   * @param {Object} param0
   * @param {number} param0.user_id
   * @param {number} [param0.admin_id]
   * @param {string} param0.message
   * @returns {Promise<Object>}
   */
  async sendUserSupportChat({ user_id, admin_id = null, message }) {
    try {
      const currentTime = moment()
    .tz("Asia/Kolkata")
    .format("YYYY-MM-DD HH:mm:ss");

  const insertQuery = `
    INSERT INTO tbl_support_chats
    (user_id, admin_id, message, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `;

  const [result] = await pool.query(insertQuery, [
    Number(user_id),
    admin_id ? Number(admin_id) : null,
    String(message).trim(),
    currentTime,
    currentTime
  ]);

      const selectQuery = `
        SELECT
          sc.*,
          CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, '')) AS user_name,
          a.name AS admin_name
        FROM tbl_support_chats sc
        LEFT JOIN tbl_registration u ON u.id = sc.user_id
        LEFT JOIN tbl_admin a ON a.id = sc.admin_id
        WHERE sc.id = ?
      `;
      const [rows] = await pool.query(selectQuery, [result.insertId]);
      return rows[0] || { id: result.insertId, user_id, admin_id, message };
    } catch (error) {
      console.error("TransferRequestModel.sendUserSupportChat Error =>", error);
      throw error;
    }
  }

  /**
   * Approve a transfer request directly inside a transaction.
   *
   * @param {number} transferId
   * @param {number} adminId
   * @returns {Promise<Object>}
   */
  async approveTransferRequest(transferId, adminId, matchUsername = null, matchIdReqId = null) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // 1. Get the transfer request
      const [transRows] = await conn.query(
        `SELECT tr.*, s.site_name
         FROM tbl_transfer_requests tr
         LEFT JOIN tbl_demo_sites s ON s.id = tr.site_id AND s.is_deleted = 0
         WHERE tr.id = ? FOR UPDATE`,
        [Number(transferId)]
      );
      const transfer = transRows[0];
      if (!transfer) {
        throw new Error("Transfer request not found");
      }

      if (transfer.status !== "pending") {
        throw new AppError(transfer.status === "cancel" ? "This request has been cancelled by the user." : `Transfer request is already ${transfer.status}`, 409);
      }

      const userId = transfer.user_id;
      const amount = Number(transfer.amount);

      // 2. Get user current wallet balance
      const [walletRows] = await conn.query(
        `SELECT total_amount
         FROM tbl_transaction_history
         WHERE user_id = ?
         ORDER BY trans_id DESC LIMIT 1`,
        [userId]
      );
      const currentBalance = walletRows.length ? Number(walletRows[0].total_amount) : 0;

      let transId = null;

      // 3. Process according to transfer_mode
      if (transfer.transfer_mode === "app_to_id") {
        // App to ID -> Debit (trans_type = 1)
        if (currentBalance < amount) {
          throw new Error("Insufficient Wallet Balance!");
        }

        const newBalance = Number((currentBalance - amount).toFixed(2));
        const reasonText = buildTransferReason('TRANSFER FROM APP TO ID', transfer.site_name);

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
        transId = transResult.insertId;

      } else if (transfer.transfer_mode === "id_to_app") {
        // ID to App -> Credit (trans_type = 2)
        const newBalance = Number((currentBalance + amount).toFixed(2));
        const reasonText = buildTransferReason('TRANSFER FROM ID TO APP', transfer.site_name);

        // Insert into tbl_with_dep
        const [withDepResult] = await conn.query(
          `INSERT INTO tbl_with_dep
             (method, user_id, amount, trans_type, userBy, reasons, created_date)
           VALUES (3, ?, ?, 2, ?, ?, ?)`,
          [userId, amount, adminId, reasonText, getISTTime()]
        );
        const withDepId = withDepResult.insertId;

        // Insert into tbl_transaction_history
        const [transResult] = await conn.query(
          `INSERT INTO tbl_transaction_history
             (d_w_id, user_id, credit_amount, total_amount, type, t_status, transaction_date, userBy, transfer_by)
           VALUES (?, ?, ?, ?, 'Credit', 'Deposit by Admin', ?, ?, 3)`,
          [withDepId, userId, amount, newBalance, getISTTime(), adminId]
        );
        transId = transResult.insertId;
      }

      // 4. Update tbl_transfer_requests to approved
      await conn.query(
        `UPDATE tbl_transfer_requests
         SET status = 'approved',
             trans_id = ?,
             admin_id = ?,
             updated_at = ?
         WHERE id = ?`,
        [transId, adminId, getISTTime(), transferId]
      );

      // 5. Update corresponding match ID request status to approved as well, if applicable!
      if (transfer.match_id_req_id) {
        await conn.query(
          `UPDATE tbl_match_id_reqs
            SET status = 'approved',
                admin_id = ?,
                updated_at = ?
            WHERE id = ? AND status = 'pending'`,
          [adminId, getISTTime(), transfer.match_id_req_id]
        );
      }

      // 6. Save the Match User ID if the admin edited it in the dialog. The
      // dialog shows the request's own Match ID username when it has one,
      // otherwise the user's most recent Match ID on this site (see the note
      // above the class), so an edit is saved to that same row.
      const newUsername = String(matchUsername ?? "").trim();
      if (newUsername) {
        const reqId = matchIdReqId || transfer.match_id_req_id;
        let hasLinkedRow = false;

        if (reqId) {
          const [linkedRows] = await conn.query(
            "SELECT match_username FROM tbl_user_match_ids WHERE match_id_req_id = ? AND user_id = ?",
            [reqId, userId]
          );
          hasLinkedRow = linkedRows.length > 0;
          if (hasLinkedRow && linkedRows[0].match_username !== newUsername) {
            await conn.query(
              `UPDATE tbl_user_match_ids
               SET match_username = ?,
                   updated_at = ?
               WHERE match_id_req_id = ? AND user_id = ?`,
              [newUsername, getISTTime(), reqId, userId]
            );
          }
        }

        if (!hasLinkedRow) {
          const [latestRows] = await conn.query(
            `SELECT id, match_username
               FROM tbl_user_match_ids
              WHERE user_id = ? AND site_id = ?
              ORDER BY id DESC
              LIMIT 1`,
            [userId, transfer.site_id]
          );
          if (latestRows.length > 0 && latestRows[0].match_username !== newUsername) {
            await conn.query(
              `UPDATE tbl_user_match_ids
               SET match_username = ?,
                   updated_at = ?
               WHERE id = ?`,
              [newUsername, getISTTime(), latestRows[0].id]
            );
          }
        }
      }

      await conn.commit();
      return { success: true };
    } catch (error) {
      await conn.rollback();
      console.error("TransferRequestModel.approveTransferRequest Error =>", error);
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * Reject a transfer request directly inside a transaction.
   *
   * @param {number} transferId
   * @param {number} adminId
   * @param {string} reason
   * @returns {Promise<Object>}
   */
  async rejectTransferRequest(transferId, adminId, reason) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // 1. Get the transfer request
      const [transRows] = await conn.query(
        "SELECT * FROM tbl_transfer_requests WHERE id = ? FOR UPDATE",
        [Number(transferId)]
      );
      const transfer = transRows[0];
      if (!transfer) {
        throw new Error("Transfer request not found");
      }

      if (transfer.status !== "pending") {
        throw new AppError(transfer.status === "cancel" ? "This request has been cancelled by the user." : `Transfer request is already ${transfer.status}`, 409);
      }

      // 2. Update transfer request to rejected
      await conn.query(
        `UPDATE tbl_transfer_requests
         SET status = 'rejected',
             rejection_reason = ?,
             admin_id = ?,
             updated_at = ?
         WHERE id = ?`,
        [reason, adminId, getISTTime(), transferId]
      );

      // 3. Update corresponding match ID request status to rejected as well, if applicable!
      if (transfer.match_id_req_id) {
        await conn.query(
          `UPDATE tbl_match_id_reqs
           SET status = 'rejected',
               rejection_reason = ?,
               admin_id = ?,
               updated_at = ?
           WHERE id = ? AND status = 'pending'`,
          [reason, adminId, getISTTime(), transfer.match_id_req_id]
        );
      }

      await conn.commit();
      return { success: true };
    } catch (error) {
      await conn.rollback();
      console.error("TransferRequestModel.rejectTransferRequest Error =>", error);
      throw error;
    } finally {
      conn.release();
    }
  }
}

module.exports = new TransferRequestModel();
