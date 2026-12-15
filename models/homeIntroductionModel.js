// models/homeIntroductionModel.js

const pool = require("../config/database");

class HomeIntroductionModel {
  async getAllIntroduction() {
    const query = `
      SELECT
        id,
        title,
        description,
        images
      FROM tbl_home_introduction
      WHERE status = 1
      ORDER BY id DESC
    `;

    const [rows] = await pool.execute(query);
    return rows;
  }

  async getIntroductionById(id) {
    const query = `
      SELECT
        id,
        title,
        description,
        images
      FROM tbl_home_introduction
      WHERE id = ? AND status = 1
    `;

    const [rows] = await pool.execute(query, [id]);
    return rows[0] || null;
  }

  async deleteIntroduction(id) {
    const query = `
      UPDATE tbl_home_introduction
      SET status = 0
      WHERE id = ? AND status = 1
    `;

    const [result] = await pool.execute(query, [id]);
    return result;
  }

  async updateIntroduction(id, data) {
    const {
      title,
      description,
      images
    } = data;

    const query = `
      UPDATE tbl_home_introduction
      SET
        title = ?,
        description = ?,
        images = ?
      WHERE id = ? AND status = 1
    `;

    const [result] = await pool.execute(query, [title, description, images, id]);
    return result;
  }
}

module.exports = new HomeIntroductionModel();