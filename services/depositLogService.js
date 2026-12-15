const depositLogModel = require('../models/depositLogModel');

class DepositLogService {
  async getLogs(params) {
    const page   = Math.max(1, Number(params.page)  || 1);
    const limit  = Math.max(1, Number(params.limit) || 10);
    const offset = (page - 1) * limit;

    const [data, total] = await Promise.all([
      depositLogModel.fetchLogs({ ...params, limit, offset }),
      depositLogModel.countLogs(params),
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

module.exports = new DepositLogService();
