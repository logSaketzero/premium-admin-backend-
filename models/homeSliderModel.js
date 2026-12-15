const pool = require("../config/database");
const { getISTTime } = require("../utils/timeHelper");

class HomeSliderModel {
  async addSlider(data) {
    const query = `
      INSERT INTO tbl_home_slider (
        title,
        slider_heading,
        images,
        status,
        userBy,
        modified
      ) VALUES (?, ?, ?, 1, ?, ?)
    `;

    const values = [
      data.title,
      data.slider_heading,
      data.images,
      data.userBy,
      getISTTime(),
    ];

    const [result] = await pool.execute(query, values);
    return result;
  }

  async updateSlider(id, data) {
    const query = `
      UPDATE tbl_home_slider
      SET
        title = ?,
        slider_heading = ?,
        images = ?,
        userBy = ?,
        modified = ?
      WHERE id = ? AND status = 1
    `;

    const values = [
      data.title,
      data.slider_heading,
      data.images,
      data.userBy,
      getISTTime(),
      id,
    ];

    const [result] = await pool.execute(query, values);
    return result;
  }

  async getSliderById(id) {
    const query = `
      SELECT *
      FROM tbl_home_slider
      WHERE id = ? AND status = 1
    `;

    const [rows] = await pool.execute(query, [id]);
    return rows[0];
  }
}

module.exports = new HomeSliderModel();
