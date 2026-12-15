const walletReportService = require("../services/walletReportService");

class WalletReportController {
  async getWalletReportTotalCount(req, res) {
    try {
      const response =
        await walletReportService.getWalletReportTotalCount(req);

      return res.status(200).json({
        success: true,
        message: "Wallet report total count fetched successfully.",
        data: response,
      });
    } catch (error) {
      console.log("Wallet Report Controller Error =>", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  }
  // controllers/walletReportController.js

async getWalletReportViewAllResult(req, res) {
  try {

    const response =
      await walletReportService.getWalletReportViewAllResult(req);

    return res.status(200).json({
      success: true,
      message: "Wallet report view all result fetched successfully.",
      data: response.rows,
      pagination: response.pagination,
    });

  } catch (error) {

    console.log(
      "Wallet Report View All Result Controller Error =>",
      error
    );

    return res.status(500).json({
      success: false,
      message: error.message || "Something went wrong.",
    });
  }
  
}
  async getWalletReportFilterListing(req, res) {
    try {

      const response =
        await walletReportService.getWalletReportFilterListing(req);

      return res.status(200).json({
        success: true,
        message: "Wallet report filter listing fetched successfully.",
        data: response.data,
        totals: response.totals,
        pagination: response.pagination,
      });

    } catch (error) {

      console.log(
        "Wallet Report Filter Listing Controller Error =>",
        error
      );

      return res.status(500).json({
        success: false,
        message: error.message || "Something went wrong.",
      });
    }
  }

  
}

module.exports = new WalletReportController();
