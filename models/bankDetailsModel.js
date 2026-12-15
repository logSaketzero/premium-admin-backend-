const pool = require('../config/database');
const { getISTTime } = require('../utils/timeHelper');

// tbl_bank_details.is_blocked comes from migrations/20261023-bank-details-block.sql. A blocked record
// cannot be edited, switched Active/Inactive or deleted until it is unblocked, so every one of those
// writes below carries `AND is_blocked = 0` in its WHERE: the check and the write are one statement,
// nobody can slip an edit in between. Until the migration has run Manage Bank Details must keep
// working as before, so the column is only used once it exists (a "missing" answer is looked up
// again after a minute, so running the migration needs no restart).
let blockColumn = { exists: false, checkedAt: 0 };

async function hasBlockColumn() {
  if (blockColumn.exists || Date.now() - blockColumn.checkedAt < 60000) {
    return blockColumn.exists;
  }
  const [rows] = await pool.query("SHOW COLUMNS FROM tbl_bank_details LIKE 'is_blocked'");
  blockColumn = { exists: rows.length > 0, checkedAt: Date.now() };
  return blockColumn.exists;
}

class BankDetailsModel {
  hasBlockColumn() {
    return hasBlockColumn();
  }

  async getAll() {
    const isBlockedSelect = (await hasBlockColumn()) ? 'bd.is_blocked' : '0 AS is_blocked';
    const [rows] = await pool.query(
      `SELECT bd.id, bd.userBy, bd.bank_name, bd.name, bd.ac_no, bd.ifsc_code,
              bd.upi_id, bd.number, bd.min_value, bd.max_value, bd.qr_code,
              bd.status, ${isBlockedSelect}, bd.modified,
              IFNULL(a.user_name, 'N/A') AS admin_name
       FROM tbl_bank_details bd
       LEFT JOIN tbl_admin a ON a.id = bd.userBy
       ORDER BY bd.id DESC`
    );
    return rows;
  }

  async create(data) {
    const { userBy, bank_name, name, ac_no, ifsc_code, upi_id, number, min_value, max_value, qr_code } = data;
    const [result] = await pool.query(
      `INSERT INTO tbl_bank_details
         (userBy, bank_name, name, ac_no, ifsc_code, upi_id, number, min_value, max_value, qr_code, status, modified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        userBy || null, bank_name || null, name || null,
        ac_no || null, ifsc_code || null, upi_id || null,
        number || null,
        min_value !== '' && min_value != null ? Number(min_value) : null,
        max_value !== '' && max_value != null ? Number(max_value) : null,
        qr_code || null, getISTTime(),
      ]
    );
    return result;
  }

  async update(id, data) {
    const { userBy, bank_name, name, ac_no, ifsc_code, upi_id, number, min_value, max_value, qr_code } = data;
    const notBlocked = (await hasBlockColumn()) ? ' AND is_blocked = 0' : '';
    const baseValues = [
      userBy || null, bank_name || null, name || null,
      ac_no || null, ifsc_code || null, upi_id || null,
      number || null,
      min_value !== '' && min_value != null ? Number(min_value) : null,
      max_value !== '' && max_value != null ? Number(max_value) : null,
    ];

    if (qr_code) {
      const [result] = await pool.query(
        `UPDATE tbl_bank_details
         SET userBy=?, bank_name=?, name=?, ac_no=?, ifsc_code=?,
             upi_id=?, number=?, min_value=?, max_value=?, qr_code=?, modified=?
         WHERE id=?${notBlocked}`,
        [...baseValues, qr_code, getISTTime(), Number(id)]
      );
      return result;
    }

    const [result] = await pool.query(
      `UPDATE tbl_bank_details
       SET userBy=?, bank_name=?, name=?, ac_no=?, ifsc_code=?,
           upi_id=?, number=?, min_value=?, max_value=?, modified=?
       WHERE id=?${notBlocked}`,
      [...baseValues, getISTTime(), Number(id)]
    );
    return result;
  }

  async updateStatus(id, status) {
    const notBlocked = (await hasBlockColumn()) ? ' AND is_blocked = 0' : '';
    const [result] = await pool.query(
      `UPDATE tbl_bank_details SET status=?, modified=? WHERE id=?${notBlocked}`,
      [Number(status), getISTTime(), Number(id)]
    );
    return result;
  }

  async remove(id) {
    const notBlocked = (await hasBlockColumn()) ? ' AND is_blocked = 0' : '';
    const [result] = await pool.query(
      `DELETE FROM tbl_bank_details WHERE id=?${notBlocked}`,
      [Number(id)]
    );
    return result;
  }

  // 1 / 0 for a record that exists, null when there is no such record (or no block column yet).
  async getBlockedFlag(id) {
    if (!(await hasBlockColumn())) return null;
    const [rows] = await pool.query('SELECT is_blocked FROM tbl_bank_details WHERE id=?', [Number(id)]);
    return rows.length ? Number(rows[0].is_blocked) : null;
  }

  // Block / unblock. Deliberately leaves `modified` alone: that column is "last edited", and this is
  // not an edit of the bank detail itself.
  async setBlocked(id, blocked) {
    const [result] = await pool.query(
      'UPDATE tbl_bank_details SET is_blocked=? WHERE id=?',
      [blocked ? 1 : 0, Number(id)]
    );
    return result;
  }
}

module.exports = new BankDetailsModel();
