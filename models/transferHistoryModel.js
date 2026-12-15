const pool = require("../config/database");

// Name search -- every word typed must appear in the user's first or last
// name (any order, partial, case-insensitive via the column collation), so
// "sajjan kumar" and "kumar sajjan" both find "Sajjan Kumar". LIKE wildcards
// in the input are escaped so the text is matched literally.
function buildNameSearch(search) {
  const words = String(search ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);
  let clause = "";
  const values = [];
  words.forEach((word) => {
    const like = `%${word.replace(/[\\%_]/g, "\\$&")}%`;
    clause += " AND (u.first_name LIKE ? OR u.last_name LIKE ?)";
    values.push(like, like);
  });
  return { clause, values };
}

class TransferHistoryModel {
  /**
   * Fetch transfer request history (status != 'pending') with pagination and filters.
   */
  async getTransferHistory({
    byUser = null,
    status = null,
    adminId = null,
    dayType = null,
    ddate = null,
    fromTime = null,
    toTime = null,
    fromDate = null,
    toDate = null,
    search = "",
    limit = 10,
    offset = 0
  }) {
    try {
      let query = `
        SELECT
          tr.id AS transfer_id,
          tr.user_id,
          tr.site_id,
          tr.transfer_mode,
          tr.amount,
          tr.status,
          tr.rejection_reason,
          DATE_FORMAT(tr.updated_at, '%Y-%m-%d %H:%i:%s') AS updated_at,
          DATE_FORMAT(tr.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
          u.first_name,
          u.last_name,
          u.phone,
          a.name AS admin_name,
          ds.site_name,
          umi.match_username
        FROM tbl_transfer_requests tr
        LEFT JOIN tbl_registration u ON u.id = tr.user_id
        LEFT JOIN tbl_admin a ON a.id = tr.admin_id
        LEFT JOIN tbl_demo_sites ds ON ds.id = tr.site_id
        LEFT JOIN tbl_user_match_ids umi ON umi.user_id = tr.user_id AND umi.site_id = tr.site_id
        WHERE tr.status != 'pending'
      `;

      const params = [];

      if (byUser) {
        query += " AND tr.user_id = ?";
        params.push(Number(byUser));
      }

      if (status) {
        query += " AND tr.status = ?";
        params.push(status);
      }

      if (adminId) {
        query += " AND tr.admin_id = ?";
        params.push(Number(adminId));
      }

      const nameSearch = buildNameSearch(search);
      query += nameSearch.clause;
      params.push(...nameSearch.values);

      // Date Filtering
      if (Number(dayType) === 1 && ddate) {
        const start = `${ddate} ${fromTime || '00:00:00'}`;
        const end = `${ddate} ${toTime || '23:59:59'}`;
        query += " AND tr.updated_at >= ? AND tr.updated_at <= ?";
        params.push(start, end);
      } else if (Number(dayType) === 2 && fromDate && toDate) {
        const start = `${fromDate} 00:00:00`;
        const end = `${toDate} 23:59:59`;
        query += " AND tr.updated_at >= ? AND tr.updated_at <= ?";
        params.push(start, end);
      } else if (!dayType) {
        // Default today filter (created_at range)
        const todayStr = new Date().toISOString().split('T')[0];
        const todayStart = `${todayStr} 00:00:00`;
        const todayEnd = `${todayStr} 23:59:59`;
        query += " AND tr.created_at >= ? AND tr.created_at <= ?";
        params.push(todayStart, todayEnd);
      }

      query += " GROUP BY tr.id ORDER BY tr.id DESC LIMIT ? OFFSET ?";
      params.push(Number(limit), Number(offset));

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      console.error("TransferHistoryModel.getTransferHistory Error =>", error);
      throw error;
    }
  }

  /**
   * Count transfer request history records (status != 'pending') with filters.
   */
  async countTransferHistory({
    byUser = null,
    status = null,
    adminId = null,
    dayType = null,
    ddate = null,
    fromTime = null,
    toTime = null,
    fromDate = null,
    toDate = null,
    search = ""
  }) {
    try {
      let query = `
        SELECT COUNT(DISTINCT tr.id) AS total
        FROM tbl_transfer_requests tr
        LEFT JOIN tbl_registration u ON u.id = tr.user_id
        LEFT JOIN tbl_admin a ON a.id = tr.admin_id
        LEFT JOIN tbl_demo_sites ds ON ds.id = tr.site_id
        LEFT JOIN tbl_user_match_ids umi ON umi.user_id = tr.user_id AND umi.site_id = tr.site_id
        WHERE tr.status != 'pending'
      `;

      const params = [];

      if (byUser) {
        query += " AND tr.user_id = ?";
        params.push(Number(byUser));
      }

      if (status) {
        query += " AND tr.status = ?";
        params.push(status);
      }

      if (adminId) {
        query += " AND tr.admin_id = ?";
        params.push(Number(adminId));
      }

      const nameSearch = buildNameSearch(search);
      query += nameSearch.clause;
      params.push(...nameSearch.values);

      // Date Filtering
      if (Number(dayType) === 1 && ddate) {
        const start = `${ddate} ${fromTime || '00:00:00'}`;
        const end = `${ddate} ${toTime || '23:59:59'}`;
        query += " AND tr.updated_at >= ? AND tr.updated_at <= ?";
        params.push(start, end);
      } else if (Number(dayType) === 2 && fromDate && toDate) {
        const start = `${fromDate} 00:00:00`;
        const end = `${toDate} 23:59:59`;
        query += " AND tr.updated_at >= ? AND tr.updated_at <= ?";
        params.push(start, end);
      } else if (!dayType) {
        const todayStr = new Date().toISOString().split('T')[0];
        const todayStart = `${todayStr} 00:00:00`;
        const todayEnd = `${todayStr} 23:59:59`;
        query += " AND tr.created_at >= ? AND tr.created_at <= ?";
        params.push(todayStart, todayEnd);
      }

      const [rows] = await pool.query(query, params);
      return rows[0]?.total || 0;
    } catch (error) {
      console.error("TransferHistoryModel.countTransferHistory Error =>", error);
      throw error;
    }
  }
}

module.exports = new TransferHistoryModel();
