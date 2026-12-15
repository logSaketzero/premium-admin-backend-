const db = require("../config/database");

class BlockUserModel {
  async getBlockUserList({ page = 1, limit = 50, orderBy = "id", search = "" } = {}) {
    try {
      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.max(1, Number(limit) || 50);
      const offset = (pageNum - 1) * limitNum;
      const searchTerm = String(search || "").trim();

      const allowedColumns = ["id", "created", "first_name", "last_name", "email", "phone"];
      const sortColumn = allowedColumns.includes(orderBy) ? orderBy : "id";

      const whereParts = ["status = '0'"];
      const queryParams = [];

      if (searchTerm) {
        const like = `%${searchTerm}%`;
        whereParts.push(
          "(first_name LIKE ? OR last_name LIKE ? OR CONCAT_WS(' ', first_name, last_name) LIKE ? OR email LIKE ? OR phone LIKE ?)"
        );
        queryParams.push(like, like, like, like, like);
      }

      const whereClause = whereParts.join(" AND ");

      const countQuery = `
        SELECT COUNT(*) AS totalRecords 
        FROM tbl_registration 
        WHERE ${whereClause}
      `;
      const [countRows] = await db.query(countQuery, queryParams);
      const totalRecords = Number(countRows[0]?.totalRecords || 0);

      const query = `
        SELECT first_name, last_name, email, phone, id, status, created, isRefer_to, referral_code 
        FROM tbl_registration 
        WHERE ${whereClause} 
        ORDER BY ${sortColumn} DESC 
        LIMIT ? OFFSET ?
      `;

      const [rows] = await db.query(query, [...queryParams, limitNum, offset]);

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
      console.error("BlockUser Model getBlockUserList Error =>", error);
      throw error;
    }
  }
}

module.exports = new BlockUserModel();
