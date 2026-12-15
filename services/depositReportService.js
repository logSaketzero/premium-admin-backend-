const depositReportModel = require('../models/depositReportModel');

class DepositReportService {
  async getSummary(params) {
    return depositReportModel.getSummary(params);
  }

  async getList(params) {
    const page   = parseInt(params.page  || 1, 10);
    const limit  = parseInt(params.limit || 10, 10);
    const offset = (page - 1) * limit;

    const [rows, total, summary] = await Promise.all([
      depositReportModel.fetchList({ ...params, limit, offset }),
      depositReportModel.countList(params),
      depositReportModel.getSummary(params),
    ]);

    return {
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      summary,
    };
  }
}

module.exports = new DepositReportService();