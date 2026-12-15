const bulkFakeDepositModel = require('../models/bulkFakeDepositModel');

class BulkFakeDepositService {

  async updateBulkFakeDeposit(data) {

    const { deposit_ids, fake_deposit, admin_id } = data;

    if (!Array.isArray(deposit_ids) || deposit_ids.length === 0) {
      throw new Error('deposit_ids array is required');
    }

    if (![0, 1].includes(Number(fake_deposit))) {
      throw new Error('fake_deposit must be 0 or 1');
    }

    await bulkFakeDepositModel.updateBulkFakeDeposit({
      deposit_ids,
      fake_deposit,
      admin_id,
    });

    return {
      deposit_ids,
      fake_deposit
    };
  }
}

module.exports = new BulkFakeDepositService();
