const pool = require("../config/database");
const { getISTTime } = require('../utils/timeHelper');

const accountFieldColumns = [
  "bank_name",
  "bank_enable",
  "bank_required",
  "bank_account",
  "account_enable",
  "account_required",
  "bank_ifsc",
  "ifsc_enable",
  "ifsc_required",
  "holder_name",
  "holder_enable",
  "holder_required",
  "acc_type",
  "acc_type_enable",
  "acc_type_required",
  "pan_card",
  "pan_enable",
  "pan_required",
  "addhar_card",
  "addhar_enable",
  "addhar_required",
  "upi_id",
  "upi_enable",
  "upi_required",
  "phone_pay",
  "phone_enable",
  "phone_required",
  "g_pay",
  "g_enable",
  "g_required",
  "paytm",
  "paytm_enable",
  "paytm_required"
];

class UserBankAccountFieldModel {
  async getAccountFields() {
    const query = `
      SELECT
        id,
        ${accountFieldColumns.join(",\n        ")}
      FROM tbl_account_field
      WHERE id = 1
    `;

    const [rows] = await pool.execute(query);
    return rows[0] || null;
  }

  async updateAccountFields(data) {
    const assignments = accountFieldColumns
      .map((column) => `${column} = ?`)
      .join(",\n        ");

    const query = `
      UPDATE tbl_account_field
      SET
        ${assignments},
        modified = ?
      WHERE id = 1
    `;

    const values = [...accountFieldColumns.map((column) => data[column]), getISTTime()];
    const [result] = await pool.execute(query, values);
    return result;
  }
}

module.exports = new UserBankAccountFieldModel();
