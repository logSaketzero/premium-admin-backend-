const transferHistoryModel = require("../models/transferHistoryModel");

class TransferHistoryService {
  /**
   * Fetch paginated and filtered transfer history requests.
   */
  async getTransferHistory(params = {}) {
    const page = parseInt(params.page || 1, 10);
    const limit = parseInt(params.limit || 10, 10);
    const offset = (page - 1) * limit;

    const byUser = params.by_user || null;
    const status = params.status || null;
    const adminId = params.admin_id || null;
    const dayType = params.day_type || null;
    const ddate = params.ddate || null;
    const fromTime = params.from_time || null;
    const toTime = params.to_time || null;
    const fromDate = params.from_date || null;
    const toDate = params.to_date || null;
    const search = params.search || "";

    const queryFilters = {
      byUser,
      status,
      adminId,
      dayType,
      ddate,
      fromTime,
      toTime,
      fromDate,
      toDate,
      search,
      limit,
      offset
    };

    const [data, total] = await Promise.all([
      transferHistoryModel.getTransferHistory(queryFilters),
      transferHistoryModel.countTransferHistory(queryFilters)
    ]);

    return {
      success: true,
      message: "Transfer history fetched successfully",
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }
}

module.exports = new TransferHistoryService();
