const fastWithdrawalModel = require("../models/fastWithdrawalModel");

class FastWithdrawalService {
  async get() {
    const data = await fastWithdrawalModel.get();
    return { success: true, message: "Fetched successfully", data: data || null };
  }

  async update({ amount, charge, duration, status }) {
    await fastWithdrawalModel.upsert({ amount, charge, duration, status });
    const updated = await fastWithdrawalModel.get();
    return { success: true, message: "Updated successfully", data: updated };
  }
}

module.exports = new FastWithdrawalService();
