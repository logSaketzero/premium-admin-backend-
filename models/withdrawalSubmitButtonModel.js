const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

class WithdrawalSubmitButtonModel {
  async getAll() {
    const [rows] = await pool.execute(
      `SELECT id, note, status, from_time1, to_time1, from_time2, to_time2, modified
         FROM tbl_with_button
        ORDER BY id ASC`
    );
    return rows;
  }

  async getById(id) {
    const [[row]] = await pool.execute(
      `SELECT id, note, status, from_time1, to_time1, from_time2, to_time2, modified
         FROM tbl_with_button WHERE id = ?`,
      [id]
    );
    return row || null;
  }

  async update(id, { note, status, clearTimeSlots = false }) {
    let sql, params;
    if (clearTimeSlots) {
      sql = `UPDATE tbl_with_button
                SET note = ?, status = ?,
                    from_time1 = NULL, to_time1 = NULL,
                    from_time2 = NULL, to_time2 = NULL,
                    modified = ?
              WHERE id = ?`;
      params = [note ?? "", status, getISTTime(), id];
    } else {
      sql = `UPDATE tbl_with_button
                SET note = ?, status = ?, modified = ?
              WHERE id = ?`;
      params = [note ?? "", status, getISTTime(), id];
    }
    const [result] = await pool.execute(sql, params);
    return result;
  }

  async updateAutoTime(id, { from_time1, to_time1, from_time2, to_time2 }) {
    const [result] = await pool.execute(
      `UPDATE tbl_with_button
          SET from_time1 = ?, to_time1 = ?, from_time2 = ?, to_time2 = ?, modified = ?
        WHERE id = ?`,
      [from_time1 || null, to_time1 || null, from_time2 || null, to_time2 || null, getISTTime(), id]
    );
    return result;
  }
}

module.exports = new WithdrawalSubmitButtonModel();
