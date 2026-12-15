// models/blogModel.js

const pool = require("../config/database");

class BlogModel {

  async getAllBlogs() {
    const query = `
      SELECT
        id,
        page_title AS blog_title,
        sub_title,
        images,
        CASE
          WHEN userBy = 1 THEN 'Admin'
          ELSE 'User'
        END AS addedBy
      FROM tbl_blog
      WHERE status = 1
      ORDER BY id DESC
    `;

    const [rows] = await pool.execute(query);
    return rows;
  }

  async deleteBlog(id) {
    const query = `
      UPDATE tbl_blog
      SET status = 0
      WHERE id = ? AND status = 1
    `;

    const [result] = await pool.execute(query, [id]);
    return result;
  }
}

module.exports = new BlogModel();