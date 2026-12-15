const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

class FastWithdrawalModel {
  async get() {
    const [[row]] = await pool.execute(
      `SELECT id, amount, charge, duration, status, updated_at
         FROM tbl_fast_withdrawal
        LIMIT 1`
    );
    return row || null;
  }

  async upsert({ amount, charge, duration, status }) {
    const existing = await this.get();
    if (existing) {
      const [result] = await pool.execute(
        `UPDATE tbl_fast_withdrawal
            SET amount = ?, charge = ?, duration = ?, status = ?, updated_at = ?
          WHERE id = ?`,
        [amount ?? 0, charge ?? 0, duration ?? 0, status, getISTTime(), existing.id]
      );
      return result;
    } else {
      const [result] = await pool.execute(
        `INSERT INTO tbl_fast_withdrawal (amount, charge, duration, status, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [amount ?? 0, charge ?? 0, duration ?? 0, status, getISTTime()]
      );
      return result;
    }
  }
}

module.exports = new FastWithdrawalModel();
