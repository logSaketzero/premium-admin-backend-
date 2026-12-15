// models/pageModel.js

const pool = require("../config/database");

class PageModel {
  async getAllPages() {
    const query = `
      SELECT
        id,
        page_title,
        sub_title,
        images,
        CASE
          WHEN id = 1 THEN 'kushagra'
          ELSE 'Admin'
        END AS addedBy
      FROM tbl_pages
      WHERE status = 1
      ORDER BY id ASC
    `;

    const [rows] = await pool.execute(query);
    return rows;
  }
  async deletePage(id) {
    const query = `
      UPDATE tbl_pages
      SET status = 0
      WHERE id = ? AND status = 1
    `;

    const [result] = await pool.execute(query, [id]);
    return result;
  }
  
}

module.exports = new PageModel();