const db = require("../config/database");

class UsersStatticsModel {
  async getUserStatistics(filters) {
    const { userId, dayType, ddate, fromDate, toDate } = filters;

    // Infer dayType if not provided
    let inferredDayType = dayType;
    if (!inferredDayType) {
      if (ddate) {
        inferredDayType = "1";
      } else if (fromDate || toDate) {
        inferredDayType = "2";
      }
    }

    // Helper for YYYY-MM-DD date string formatting
    const formatDateStr = (d) => {
      if (!d) return "";
      if (typeof d === "string" && d.length >= 10) return d.slice(0, 10);
      try {
        return new Date(d).toISOString().slice(0, 10);
      } catch (e) {
        return String(d);
      }
    };

    const ddateStr = formatDateStr(ddate);
    const fromDateStr = formatDateStr(fromDate);
    const toDateStr = formatDateStr(toDate);

    // Calculate 6-month cutoff date string (YYYY-MM-DD)
    const now = new Date();
    const cutoffDate = new Date(now);
    cutoffDate.setMonth(now.getMonth() - 6);
    const cutoffStr = cutoffDate.toISOString().slice(0, 10);

    // Determine target table(s)
    let target = "current"; // 'current', 'archive', 'both'

    if (inferredDayType === "1" && ddateStr) {
      if (ddateStr < cutoffStr) {
        target = "archive";
      } else {
        target = "current";
      }
    } else if (inferredDayType === "2" && (fromDateStr || toDateStr)) {
      if (toDateStr && toDateStr < cutoffStr) {
        // Entire range is older than 6 months
        target = "archive";
      } else if (fromDateStr && fromDateStr < cutoffStr) {
        // Range spans across cutoff date
        target = "both";
      } else if (fromDateStr && fromDateStr >= cutoffStr) {
        // Entire range is within current 6 months
        target = "current";
      } else {
        // Fallback to both if range is ambiguous
        target = "both";
      }
    }

    let query = "";
    const values = [];

    // Base query assembly
    if (target === "both") {
      query = `
        SELECT 
          unified.t_status, 
          SUM(unified.credit_amount) as total_credit, 
          SUM(unified.debit_amount) as total_debit
        FROM (
          SELECT t_status, credit_amount, debit_amount, transaction_pk, transaction_date, user_id FROM tbl_transaction_history
          UNION ALL
          SELECT t_status, credit_amount, debit_amount, transaction_pk, transaction_date, user_id FROM tbl_archive_trans_his
        ) AS unified
        LEFT JOIN tbl_deposit_list dl ON unified.transaction_pk = dl.id
        WHERE (unified.t_status != 'Deposit' OR (unified.t_status = 'Deposit' AND COALESCE(dl.fake_deposit, 0) = 0))
      `;

      if (userId) {
        query += " AND unified.user_id = ? ";
        values.push(userId);
      }

      if (inferredDayType === "1" && ddateStr) {
        query += " AND DATE(unified.transaction_date) = ? ";
        values.push(ddateStr);
      } else if (inferredDayType === "2") {
        if (fromDateStr && toDateStr) {
          query += " AND DATE(unified.transaction_date) >= ? AND DATE(unified.transaction_date) <= ? ";
          values.push(fromDateStr, toDateStr);
        } else if (fromDateStr) {
          query += " AND DATE(unified.transaction_date) >= ? ";
          values.push(fromDateStr);
        } else if (toDateStr) {
          query += " AND DATE(unified.transaction_date) <= ? ";
          values.push(toDateStr);
        }
      }

      query += " GROUP BY unified.t_status ";
    } else {
      const tableName = target === "archive" ? "tbl_archive_trans_his" : "tbl_transaction_history";

      query = `
        SELECT 
          th.t_status, 
          SUM(th.credit_amount) as total_credit, 
          SUM(th.debit_amount) as total_debit
        FROM ${tableName} th
        LEFT JOIN tbl_deposit_list dl ON th.transaction_pk = dl.id
        WHERE (th.t_status != 'Deposit' OR (th.t_status = 'Deposit' AND COALESCE(dl.fake_deposit, 0) = 0))
      `;

      if (userId) {
        query += " AND th.user_id = ? ";
        values.push(userId);
      }

      if (inferredDayType === "1" && ddateStr) {
        query += " AND DATE(th.transaction_date) = ? ";
        values.push(ddateStr);
      } else if (inferredDayType === "2") {
        if (fromDateStr && toDateStr) {
          query += " AND DATE(th.transaction_date) >= ? AND DATE(th.transaction_date) <= ? ";
          values.push(fromDateStr, toDateStr);
        } else if (fromDateStr) {
          query += " AND DATE(th.transaction_date) >= ? ";
          values.push(fromDateStr);
        } else if (toDateStr) {
          query += " AND DATE(th.transaction_date) <= ? ";
          values.push(toDateStr);
        }
      }

      query += " GROUP BY th.t_status ";
    }

    try {
      const [rows] = await db.query(query, values);
      return rows;
    } catch (error) {
      console.error("User Statistics Model Query Error =>", error);
      throw error;
    }
  }
}

module.exports = new UsersStatticsModel();
