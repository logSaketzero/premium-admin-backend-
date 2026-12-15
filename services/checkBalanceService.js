const checkBalanceModel = require("../models/checkBalanceModel");
const AppError = require("../errors/AppError");

class CheckBalanceService {
  async getBalances(filters = {}) {
    const {
      page = 1,
      limit = 10,
    } = filters;

    const currentPage = Number(page) > 0 ? Number(page) : 1;
    const perPage = Number(limit) > 0 ? Math.min(Number(limit), 100) : 10;
    const offset = (currentPage - 1) * perPage;

    const response = await checkBalanceModel.getBalances({
      ...filters,
      limit: perPage,
      offset
    });

    const totalPages = Math.ceil(response.total / perPage);

    return {
      success: true,
      message: "Balances fetched successfully",
      data: response.rows,
      pagination: {
        currentPage,
        perPage,
        totalRecords: response.total,
        totalPages,
        hasMore: currentPage < totalPages,
      }
    };
  }

  async approveDifference(differenceId, loggedAdminId) {
    const parsedId = parseInt(differenceId, 10);
    if (isNaN(parsedId)) {
      throw new AppError("Invalid difference_id", 400);
    }

    const result = await checkBalanceModel.approveDifference(parsedId, loggedAdminId);
    if (result.affectedRows === 0) {
      throw new AppError("Difference record not found", 404);
    }

    return {
      success: true,
      message: "Balance difference status toggled successfully"
    };
  }

  async getTotalBalance(filters = {}) {
    const total_balance = await checkBalanceModel.getTotalBalance(filters);
    return {
      success: true,
      message: "Total balance fetched successfully.",
      data: {
        total_balance
      }
    };
  }
}

module.exports = new CheckBalanceService();
