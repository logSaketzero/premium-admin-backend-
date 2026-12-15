const pool = require("../config/database");
const { getISTTime } = require("../utils/timeHelper");

// Single-row table (id = 1): the OCR engine a super admin chose in the admin panel.
// The user backend reads the same row on every screenshot.
class OcrSettingModel {
  async get() {
    const [[row]] = await pool.execute(
      `SELECT s.engine, s.updated_by, DATE_FORMAT(s.updated_at, '%Y-%m-%d %H:%i:%s') AS updated_at, a.name AS updated_by_name
         FROM tbl_ocr_setting s
         LEFT JOIN tbl_admin a ON a.id = s.updated_by
        WHERE s.id = 1`
    );
    return row || null;
  }

  async set(engine, adminId) {
    await pool.execute(
      `INSERT INTO tbl_ocr_setting (id, engine, updated_by, updated_at)
       VALUES (1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         engine = VALUES(engine),
         updated_by = VALUES(updated_by),
         updated_at = VALUES(updated_at)`,
      [engine, adminId, getISTTime()]
    );
  }
}

module.exports = new OcrSettingModel();
