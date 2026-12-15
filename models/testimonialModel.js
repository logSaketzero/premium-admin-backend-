// models/testimonialModel.js

const pool = require("../config/database");

class TestimonialModel {
  async getAllTestimonials() {
    const query = `
      SELECT
        id,
        name,
        designation,
        description,
        images,
        CASE
          WHEN userBy = 24 THEN 'kushagra'
          ELSE 'Admin'
        END AS addedBy
      FROM tbl_testimonials
      WHERE status = 1
      ORDER BY id DESC
    `;

    const [rows] = await pool.execute(query);
    return rows;
  }

   async deleteTestimonial(id) {
    const query = `
      UPDATE tbl_testimonials
      SET status = 0
      WHERE id = ? AND status = 1
    `;

    const [result] = await pool.execute(query, [id]);
    return result;
  }
  
}

module.exports = new TestimonialModel();