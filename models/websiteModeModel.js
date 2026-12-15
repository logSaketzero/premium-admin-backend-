const pool = require("../config/database");
const { getISTTime } = require("../utils/timeHelper");

class WebsiteModeModel {
  async get() {
    const [[row]] = await pool.execute(
      `SELECT id, title, date, time, status, modified FROM tbl_website_on_off WHERE id = 1`
    );
    return row || null;
  }

  async update({ title, date, time, status }) {
    const [result] = await pool.execute(
      `UPDATE tbl_website_on_off
          SET title = ?, date = ?, time = ?, status = ?, modified = ?
        WHERE id = 1`,
      [title ?? "", date ?? null, time ?? null, status, getISTTime()]
    );
    return result;
  }
}

module.exports = new WebsiteModeModel();
