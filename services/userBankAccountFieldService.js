const userBankAccountFieldModel = require("../models/userBankAccountFieldModel");

const textFields = [
  "bank_name",
  "bank_account",
  "bank_ifsc",
  "holder_name",
  "acc_type",
  "pan_card",
  "addhar_card",
  "upi_id",
  "phone_pay",
  "g_pay",
  "paytm"
];

const flagFields = [
  "bank_enable",
  "bank_required",
  "account_enable",
  "account_required",
  "ifsc_enable",
  "ifsc_required",
  "holder_enable",
  "holder_required",
  "acc_type_enable",
  "acc_type_required",
  "pan_enable",
  "pan_required",
  "addhar_enable",
  "addhar_required",
  "upi_enable",
  "upi_required",
  "phone_enable",
  "phone_required",
  "g_enable",
  "g_required",
  "paytm_enable",
  "paytm_required"
];

const requiredFields = [...textFields, ...flagFields];

class UserBankAccountFieldService {
  async getAccountFields() {
    const data = await userBankAccountFieldModel.getAccountFields();

    return {
      success: true,
      message: "User bank account fields fetched successfully",
      data
    };
  }

  async updateAccountFields(body) {
    const missingFields = requiredFields.filter(
      (field) => !Object.prototype.hasOwnProperty.call(body, field)
    );

    if (missingFields.length > 0) {
      return {
        success: false,
        statusCode: 400,
        message: `Mandatory fields missing: ${missingFields.join(", ")}`
      };
    }

    const invalidTextFields = textFields.filter(
      (field) => typeof body[field] !== "string" || body[field].trim() === ""
    );

    if (invalidTextFields.length > 0) {
      return {
        success: false,
        statusCode: 400,
        message: `Invalid text fields: ${invalidTextFields.join(", ")}`
      };
    }

    const invalidFlagFields = flagFields.filter(
      (field) => ![0, 1, "0", "1"].includes(body[field])
    );

    if (invalidFlagFields.length > 0) {
      return {
        success: false,
        statusCode: 400,
        message: `Enable and required fields must be 0 or 1: ${invalidFlagFields.join(", ")}`
      };
    }

    const data = {};

    textFields.forEach((field) => {
      data[field] = body[field].trim();
    });

    flagFields.forEach((field) => {
      data[field] = Number(body[field]);
    });

    const result = await userBankAccountFieldModel.updateAccountFields(data);

    if (result.affectedRows === 0) {
      return {
        success: false,
        statusCode: 404,
        message: "User bank account fields not found"
      };
    }

    return {
      success: true,
      message: "User bank account fields updated successfully",
      data: result
    };
  }
}

module.exports = new UserBankAccountFieldService();
