const db = require('../config/database');

class DepositScreenshotModel {
  async getScreenshot(id) {

    const query = `
      SELECT 
        id,
        deposit_screenshot,
        deposit_date,
        user_id
      FROM tbl_deposit_list
      WHERE id = ?
      LIMIT 1
    `;

    const [rows] = await db.execute(query, [id]);

    return rows[0] || null;
  }
}

module.exports = new DepositScreenshotModel();