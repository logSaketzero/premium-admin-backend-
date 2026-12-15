const withdrawalSubmitButtonModel = require("../models/withdrawalSubmitButtonModel");
const AppError = require("../errors/AppError");

class WithdrawalSubmitButtonService {
  async getAll() {
    const data = await withdrawalSubmitButtonModel.getAll();
    return { success: true, message: "Fetched successfully", data };
  }

  async update(id, { note, status }) {
    const existing = await withdrawalSubmitButtonModel.getById(id);
    if (!existing) throw new AppError("Record not found", 404);

    const statusChanged = Number(existing.status) !== Number(status);
    await withdrawalSubmitButtonModel.update(id, { note, status, clearTimeSlots: statusChanged });
    const updated = await withdrawalSubmitButtonModel.getById(id);
    return { success: true, message: "Updated successfully", data: updated };
  }

  async updateAutoTime(id, { from_time1, to_time1, from_time2, to_time2 }) {
    const existing = await withdrawalSubmitButtonModel.getById(id);
    if (!existing) throw new AppError("Record not found", 404);

    await withdrawalSubmitButtonModel.updateAutoTime(id, { from_time1, to_time1, from_time2, to_time2 });
    const updated = await withdrawalSubmitButtonModel.getById(id);
    return { success: true, message: "Auto time updated successfully", data: updated };
  }
}

module.exports = new WithdrawalSubmitButtonService();
