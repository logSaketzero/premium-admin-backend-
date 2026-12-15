const db = require('../config/database');

class DepositReportModel {
  buildWhereClause(params) {
    let where = ' WHERE dl.fake_deposit = 0 AND dl.deposit_id IS NOT NULL ';
    const values = [];

    if (params.min_amount) {
      where += ' AND dl.deposit_amount_step1 >= ? ';
      values.push(Number(params.min_amount));
    }
    if (params.max_amount) {
      where += ' AND dl.deposit_amount_step1 <= ? ';
      values.push(Number(params.max_amount));
    }

    if (params.day_type === '1' && params.ddate) {
      where += ' AND DATE(dl.approved_date) = ? ';
      values.push(params.ddate);
    }

    if (params.day_type === '2') {
      if (params.from_date) {
        where += ' AND DATE(dl.approved_date) >= ? ';
        values.push(params.from_date);
      }
      if (params.to_date) {
        where += ' AND DATE(dl.approved_date) <= ? ';
        values.push(params.to_date);
      }
    }

    return { where, values };
  }

  async fetchList(params) {
    const { limit, offset } = params;
    const { where, values } = this.buildWhereClause(params);

    const query = `
      SELECT
        dl.id, dl.user_id, dl.admin_id,
        dl.deposit_id          AS transaction_id,
        dl.deposit_amount,
        dl.deposit_amount_step1,
        dl.deposit_date,
        dl.deposit_screenshot,
        dl.status, dl.approved_date,
        TRIM(CONCAT(IFNULL(r.first_name, ''), ' ', IFNULL(r.last_name, ''))) AS full_name,
        IFNULL(r.phone, '-') AS phone,
        IFNULL(a.name, '-')  AS admin_name
      FROM tbl_deposit_list dl
      LEFT JOIN tbl_registration r ON r.id = dl.user_id
      LEFT JOIN tbl_admin a ON a.id = dl.admin_id
      ${where}
      ORDER BY dl.id DESC
      LIMIT ? OFFSET ?
    `;

    values.push(Number(limit), Number(offset));
    const [rows] = await db.execute(query, values);
    return rows;
  }

  async countList(params) {
    const { where, values } = this.buildWhereClause(params);
    const [rows] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM tbl_deposit_list dl
       LEFT JOIN tbl_registration r ON r.id = dl.user_id
       LEFT JOIN tbl_admin a ON a.id = dl.admin_id
       ${where}`,
      values
    );
    return rows?.[0]?.total || 0;
  }

  async getSummary(params) {
    const { where, values } = this.buildWhereClause(params);
    const [rows] = await db.execute(
      `SELECT COALESCE(SUM(dl.deposit_amount_step1), 0) AS total_amount
       FROM tbl_deposit_list dl
       LEFT JOIN tbl_registration r ON r.id = dl.user_id
       LEFT JOIN tbl_admin a ON a.id = dl.admin_id
       ${where}`,
      values
    );
    return { total_amount: Number(rows?.[0]?.total_amount || 0) };
  }
}

module.exports = new DepositReportModel();
