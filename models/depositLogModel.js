const db = require('../config/database');

class DepositLogModel {
  buildWhereClause(params) {
    // CI3 deposit log always shows status = 2 (rejected by screenshot scanner)
    let where = ` WHERE dl.status = 2 `;
    const values = [];

    if (params.by_user) {
      where += ` AND dl.user_id = ? `;
      values.push(params.by_user);
    }

    if (params.day_type === '1' && params.ddate) {
      where += ` AND DATE(dl.created_date) = ? `;
      values.push(params.ddate);
    }

    if (params.day_type === '2' && params.from_date) {
      where += ` AND DATE(dl.created_date) >= ? `;
      values.push(params.from_date);
    }

    if (params.day_type === '2' && params.to_date) {
      where += ` AND DATE(dl.created_date) <= ? `;
      values.push(params.to_date);
    }

    return { where, values };
  }

  async fetchLogs(params) {
    const { limit, offset } = params;
    const { where, values } = this.buildWhereClause(params);

    const query = `
      SELECT
        dl.id,
        dl.deposit_id        AS transaction_id,
        dl.deposit_amount,
        dl.deposit_amount_step1,
        dl.deposit_date,
        dl.deposit_screenshot,
        dl.ss_time_frame,
        dl.user_id,
        dl.status,
        dl.created_date,
        TRIM(CONCAT(IFNULL(r.first_name, ''), ' ', IFNULL(r.last_name, ''))) AS full_name,
        IFNULL(r.phone, '-') AS phone
      FROM tbl_deposit_log dl
      LEFT JOIN tbl_registration r ON r.id = dl.user_id
      ${where}
      ORDER BY dl.id DESC
      LIMIT ? OFFSET ?
    `;

    values.push(Number(limit), Number(offset));
    const [rows] = await db.execute(query, values);
    return rows;
  }

  async countLogs(params) {
    const { where, values } = this.buildWhereClause(params);
    const query = `
      SELECT COUNT(*) AS total
      FROM tbl_deposit_log dl
      LEFT JOIN tbl_registration r ON r.id = dl.user_id
      ${where}
    `;
    const [rows] = await db.execute(query, values);
    return rows?.[0]?.total || 0;
  }
}

module.exports = new DepositLogModel();
