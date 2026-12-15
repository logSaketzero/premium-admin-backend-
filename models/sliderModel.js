const pool = require("../config/database");

class SliderModel {
  async getAllSliders() {
    const query = `
      SELECT
        id,
        title AS slider_title,
        images,
        DATE_FORMAT(modified, '%Y-%m-%d %H:%i:%s') AS date,
        CASE
          WHEN userBy = 24 THEN 'kushagra'
          ELSE 'Admin'
          END AS addedBy
          FROM tbl_home_slider
          WHERE status = 1
          ORDER BY id DESC
         `;

    const [rows] = await pool.execute(query);

    return rows;
  }
   async deleteSlider(id) {
  const query = `
    UPDATE tbl_home_slider
    SET status = 0
    WHERE id = ? AND status = 1
  `;

    const [result] = await pool.execute(query, [id]);
    return result;
  }
}

module.exports = new SliderModel();