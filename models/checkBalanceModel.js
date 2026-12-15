const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');
const AppError = require("../errors/AppError");

class CheckBalanceModel {
  // Helper method to build query filter conditions and parameters
  buildWhereClause(filters = {}) {
    let whereClause = " WHERE b.status = 1";
    const params = [];

    if (filters.admin_id !== undefined && filters.admin_id !== null && filters.admin_id !== "") {
      whereClause += ` AND b.admin_id = ?`;
      params.push(Number(filters.admin_id));
    }

    if (filters.bank_name !== undefined && filters.bank_name !== null && filters.bank_name !== "") {
      whereClause += ` AND LOWER(TRIM(b.bank_name)) = LOWER(TRIM(?))`;
      params.push(filters.bank_name);
    }

    // Date filtering: supports ddate/date (exact match) and from_date/to_date or startDate/endDate (range match)
    if (filters.ddate !== undefined && filters.ddate !== null && filters.ddate !== "") {
      whereClause += ` AND DATE(d.created_at) = ?`;
      params.push(filters.ddate);
    } else if (filters.date !== undefined && filters.date !== null && filters.date !== "") {
      whereClause += ` AND DATE(d.created_at) = ?`;
      params.push(filters.date);
    } else if (
      (filters.from_date !== undefined && filters.from_date !== null && filters.from_date !== "") ||
      (filters.to_date !== undefined && filters.to_date !== null && filters.to_date !== "") ||
      (filters.startDate !== undefined && filters.startDate !== null && filters.startDate !== "") ||
      (filters.endDate !== undefined && filters.endDate !== null && filters.endDate !== "")
    ) {
      const fromDate = filters.from_date || filters.startDate;
      const toDate = filters.to_date || filters.endDate;
      if (fromDate && toDate) {
        whereClause += ` AND DATE(d.created_at) BETWEEN ? AND ?`;
        params.push(fromDate, toDate);
      } else if (fromDate) {
        whereClause += ` AND DATE(d.created_at) >= ?`;
        params.push(fromDate);
      } else if (toDate) {
        whereClause += ` AND DATE(d.created_at) <= ?`;
        params.push(toDate);
      } else {
        whereClause += ` AND DATE(d.created_at) = CURDATE()`;
      }
    } else {
      whereClause += ` AND DATE(d.created_at) = CURDATE()`;
    }

    if (filters.approved !== undefined && filters.approved !== null && filters.approved !== "") {
      whereClause += ` AND d.approved = ?`;
      params.push(Number(filters.approved));
    }

    return { whereClause, params };
  }

  // Fetch morning balance differences joined with bank, admin, and entries screenshot (paginated)
  async getBalances(filters = {}) {
    try {
      const { limit, offset } = filters;
      const { whereClause, params } = this.buildWhereClause(filters);

      const dataQuery = `
        SELECT
          b.id AS bank_id,
          b.bank_name,
          a.user_name,
          d.id AS difference_id,
          d.morning_balance,
          d.approved,
          d.created_at,
          me.image AS morning_image
        FROM tbl_admin_bank_accounts b
        LEFT JOIN tbl_bank_balance_difference d
          ON b.id = d.bank_account_id
        LEFT JOIN tbl_admin a
          ON a.id = b.admin_id
        LEFT JOIN tbl_bank_balance_entries me
          ON me.bank_account_id = b.id
         AND DATE(me.created_at) = DATE(d.created_at)
        ${whereClause}
        ORDER BY d.id DESC
        LIMIT ? OFFSET ?
      `;

      const countQuery = `
        SELECT COUNT(*) AS total
        FROM tbl_admin_bank_accounts b
        LEFT JOIN tbl_bank_balance_difference d
          ON b.id = d.bank_account_id
        LEFT JOIN tbl_admin a
          ON a.id = b.admin_id
        LEFT JOIN tbl_bank_balance_entries me
          ON me.bank_account_id = b.id
         AND DATE(me.created_at) = DATE(d.created_at)
        ${whereClause}
      `;

      const [rows] = await pool.query(dataQuery, [...params, Number(limit), Number(offset)]);
      const [countRows] = await pool.query(countQuery, params);

      return {
        rows,
        total: countRows[0].total
      };
    } catch (error) {
      console.error("CheckBalanceModel.getBalances Error =>", error);
      throw error;
    }
  }

  // Calculate the total balance using only approved records (approved = 1) and matching filters
  async getTotalBalance(filters = {}) {
    try {
      // Force approved filter to 1 for total balance calculation
      const { whereClause, params } = this.buildWhereClause({ ...filters, approved: 1 });

      const query = `
        SELECT COALESCE(SUM(d.morning_balance), 0) AS total_balance
        FROM tbl_admin_bank_accounts b
        LEFT JOIN tbl_bank_balance_difference d
          ON b.id = d.bank_account_id
        LEFT JOIN tbl_admin a
          ON a.id = b.admin_id
        LEFT JOIN tbl_bank_balance_entries me
          ON me.bank_account_id = b.id
         AND DATE(me.created_at) = DATE(d.created_at)
        ${whereClause}
      `;

      const [rows] = await pool.query(query, params);
      return Number(rows[0]?.total_balance || 0);
    } catch (error) {
      console.error("CheckBalanceModel.getTotalBalance Error =>", error);
      throw error;
    }
  }

  // Approve/unapprove a morning balance entry (toggles approved status using SQL CASE statement)
  async approveDifference(differenceId, loggedAdminId) {
    try {
      const [result] = await pool.query(
        `UPDATE tbl_bank_balance_difference
         SET
             approved = CASE WHEN approved = 1 THEN 0 ELSE 1 END,
             approved_by = ?,
             approved_at = ?,
             updated_at = ?
         WHERE id = ?`,
        [loggedAdminId, getISTTime(), getISTTime(), differenceId]
      );

      return result;
    } catch (error) {
      console.error("CheckBalanceModel.approveDifference Error =>", error);
      throw error;
    }
  }
}

module.exports = new CheckBalanceModel();
