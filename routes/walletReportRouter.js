const express = require("express");
const walletReportController = require("../controllers/walletReportController");
const protect = require("../middleware/protect");

class WalletReportRouter {
  constructor() {
    this.router = express.Router();
    this.registerRoutes();
  }

  registerRoutes() {
    this.router.get(
      "/total-count",
      protect,
      walletReportController.getWalletReportTotalCount
    );

     this.router.get(
      "/view-all-result",
      protect,
      walletReportController.getWalletReportViewAllResult
    );

    this.router.get("/filter-listing",protect,walletReportController.getWalletReportFilterListing
);
  }
}

module.exports = new WalletReportRouter().router;

