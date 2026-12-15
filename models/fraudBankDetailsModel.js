const pool = require('../config/database');
const { getISTTime } = require('../utils/timeHelper');

// tbl_fraud_bank_detail comes from migrations/20261208-fraud-bank-details.sql

// What is compared and kept unique: lower case, no spaces (a UPI id is case-insensitive and an account
// number is often typed with spaces)
const toKey = (value) => String(value ?? '').replace(/\s+/g, '').toLowerCase();

class FraudBankDetailsModel {
  toKey(value) {
    return toKey(value);
  }

  async getAll() {
    const [rows] = await pool.query(
      `SELECT f.id, f.fraud_type, f.value, f.note, f.created_at,
              IFNULL(a.user_name, 'N/A') AS added_by_name
         FROM tbl_fraud_bank_detail f
         LEFT JOIN tbl_admin a ON a.id = f.added_by
        ORDER BY f.id DESC`
    );
    return rows;
  }

  // false when that type + value is already on the list
  async add({ fraudType, value, note, adminId }) {
    const [result] = await pool.query(
      `INSERT IGNORE INTO tbl_fraud_bank_detail (fraud_type, value, value_key, note, added_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [fraudType, String(value).trim(), toKey(value), note || null, adminId || null, getISTTime()]
    );
    return result.affectedRows > 0;
  }

  async remove(id) {
    const [result] = await pool.query('DELETE FROM tbl_fraud_bank_detail WHERE id = ?', [Number(id)]);
    return result.affectedRows > 0;
  }

  // The listed entries that equal the given UPI id / account number
  async findMatches({ upiId, accountNumber }) {
    const clauses = [];
    const params = [];
    if (toKey(upiId)) {
      clauses.push("(fraud_type = 'upi' AND value_key = ?)");
      params.push(toKey(upiId));
    }
    if (toKey(accountNumber)) {
      clauses.push("(fraud_type = 'account' AND value_key = ?)");
      params.push(toKey(accountNumber));
    }
    if (!clauses.length) return [];
    const [rows] = await pool.query(
      `SELECT id, fraud_type, value, note FROM tbl_fraud_bank_detail WHERE ${clauses.join(' OR ')}`,
      params
    );
    return rows;
  }
}

module.exports = new FraudBankDetailsModel();
