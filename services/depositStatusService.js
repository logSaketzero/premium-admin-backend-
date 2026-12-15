const depositStatusModel = require('../models/depositStatusModel');

class DepositStatusService {
  async changeStatus(params) {
    const { id, admin_id, expectedVerified } = params;

    if (!id) {
      throw new Error('id is required');
    }

    const result =
      await depositStatusModel.changeStatus({
        id,
        admin_id,
        expectedVerified,
      });

    return result;
  }
}

module.exports = new DepositStatusService();