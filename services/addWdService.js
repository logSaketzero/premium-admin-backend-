const addWdModel = require('../models/addWdModel');

class AddWdService {
  async list(params) {
    const page  = Math.max(1, Number(params.page  || 1));
    const limit = Math.min(100, Number(params.limit || 10));
    const [rows, total] = await Promise.all([
      addWdModel.getList(params),
      addWdModel.getCount(params),
    ]);
    return {
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getUserBalance(userId) {
    return addWdModel.getUserBalance(userId);
  }

  async save(body, userBy, screenshot) {
    return addWdModel.save({
      userId: Number(body.user_id),
      amount: body.amount,
      transType: Number(body.trans_type),
      method: Number(body.method),
      reasons: body.reasons || null,
      transferId: body.transfer_id || null,
      transactionId: body.transaction_id || null,
      screenshot: screenshot || null,
      userBy,
      // The admin chose to carry on after the "Transaction ID already exists" warning
      confirmDuplicate: body.confirm_duplicate === true,
    });
  }
}

module.exports = new AddWdService();
