const walletReportModel = require("../models/walletReportModel");

class WalletReportService {
  async getWalletReportTotalCount(req) {
    try {
      const {
        type = "current",
        userId,
        sortBy,
        fromDate,
        toDate,
      } = req.query;

      return await walletReportModel.getWalletReportTotalCount({
        type,
        userId,
        sortBy,
        fromDate,
        toDate,
      });
    } catch (error) {
      throw error;
    }
  }

  // services/walletReportService.js

async getWalletReportViewAllResult(req) {

  try {

    const {
      page = 1,
      limit = 10,
      search = "",
      user_id = "",
      type = "",
      dataType = "current",
      recordType = "200",
      fromDate = "",
      toDate = "",
    } = req.query;

    const offset = (page - 1) * limit;

    const response =
      await walletReportModel.getWalletReportViewAllResult({
        limit: Number(limit),
        offset: Number(offset),
        search,
        user_id,
        type,
        dataType,
        recordType,
        fromDate,
        toDate,
      });

    return {
      rows: response.rows,
      pagination: {
        currentPage: Number(page),
        totalRecords: response.total,
        totalPages: Math.ceil(response.total / limit),
      },
    };

  } catch (error) {
    throw error;
  }
  
}
async getWalletReportFilterListing(req) {
    try {

      const response =
        await walletReportModel.getWalletReportFilterListing(req);

      return response;

    } catch (error) {
      throw error;
    }
  }


  
}

module.exports = new WalletReportService();
