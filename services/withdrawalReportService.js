const withdrawalReportModel = require('../models/withdrawalReportModel');

class WithdrawalReportService {
  async getSummary(params) {
    return withdrawalReportModel.fetchSummary(params);
  }

  async getList(params) {
    const page   = parseInt(params.page  || 1, 10);
    const limit  = parseInt(params.limit || 10, 10);
    const offset = (page - 1) * limit;

    const [rows, total] = await Promise.all([
      withdrawalReportModel.fetchList({ ...params, limit, offset }),
      withdrawalReportModel.countList(params),
    ]);

    return {
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}

module.exports = new WithdrawalReportService();
