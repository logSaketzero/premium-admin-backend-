const fakeDepositModel = require('../models/fakeDepositModel');

class FakeDepositService {

  async updateFakeDeposit(params) {

    const {
      deposit_id,
      fake_deposit
    } = params;

    if (!deposit_id) {
      throw new Error('deposit_id is required');
    }

    if (
      fake_deposit === undefined ||
      fake_deposit === null ||
      fake_deposit === ''
    ) {
      throw new Error('fake_deposit is required');
    }

    await fakeDepositModel.updateFakeDeposit(params);

    return {
      deposit_id,
      fake_deposit
    };
  }

  async markFakeDeposit({ depositId, userId, userBy }) {
    if (!depositId || !userId) {
      throw new Error('depositId and userId are required');
    }

    const res = await fakeDepositModel.markFakeDeposit(depositId, userId, userBy || 0);
    return res;
  }

  async walletZeroChkbox({ depositIds, userId, userBy }) {
    if (!Array.isArray(depositIds) || depositIds.length === 0) {
      throw new Error('depositIds array is required');
    }
    if (!userId) {
      throw new Error('userId is required');
    }

    return await fakeDepositModel.walletZeroChkbox(depositIds, userId, userBy || 0);
  }

  async walletZero({ depositId, userId, userBy }) {
    if (!depositId || !userId) {
      throw new Error('depositId and userId are required');
    }

    return await fakeDepositModel.walletZero(depositId, userId, userBy || 0);
  }

  async walletZeroBlock({ depositId, userId, userBy }) {
    if (!depositId || !userId) {
      throw new Error('depositId and userId are required');
    }

    return await fakeDepositModel.walletZeroBlock(depositId, userId, userBy || 0);
  }

  async fakeDepositAction({ depositId, userId, action, userBy }) {
    if (!depositId || !userId) {
      throw new Error('depositId and userId are required');
    }

    if (!action || (action !== 'wallet_zero' && action !== 'wallet_zero_block')) {
      throw new Error("action must be 'wallet_zero' or 'wallet_zero_block'");
    }

    if (action === 'wallet_zero') {
      return await this.walletZero({ depositId, userId, userBy });
    }

    // wallet_zero_block
    return await this.walletZeroBlock({ depositId, userId, userBy });
  }

  async getList(params) {
    const page   = Math.max(1, Number(params.page)  || 1);
    const limit  = Math.max(1, Number(params.limit) || 10);
    const offset = (page - 1) * limit;

    const [data, total] = await Promise.all([
      fakeDepositModel.fetchList({ ...params, limit, offset }),
      fakeDepositModel.countList(params),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

module.exports = new FakeDepositService();