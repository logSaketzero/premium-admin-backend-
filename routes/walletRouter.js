const express = require("express");

const walletController = require("../controllers/walletController");
const protect = require("../middleware/protect");
const validate = require("../middleware/validate");
const createUploader = require("../middleware/uploads");
const {
  approveDepositSchema,
  processWithdrawalSchema,
  walletZeroSchema,
  updateMinWalletSchema,
  todaysBalanceQuerySchema,
  checkTransactionIdSchema,
  checkRecentDuplicateSchema,
} = require("../validators/walletValidators");

const upload = createUploader("transaction");

class WalletRouter {

  constructor() {
    this.router = express.Router();
    this.registerRoutes();
  }

  registerRoutes() {

    // Approve a pending deposit request -- credits the user wallet
    this.router.post(
      "/deposit/approve",
      protect,
      validate(approveDepositSchema),
      walletController.approveDeposit
    );

    // Process a withdrawal -- debits the user wallet, optional charge,
    // optional screenshot upload (field name: screen_short)
    this.router.post(
      "/withdrawal/process",
      protect,
      upload.single("screen_short"),
      validate(processWithdrawalSchema),
      walletController.processWithdrawal
    );

    // Wallet zero (with optional block) -- fake-screenshot remediation
    this.router.post(
      "/zero",
      protect,
      validate(walletZeroSchema),
      walletController.walletZero
    );

    // ---------- SLICE B: Wallet config & dashboards ----------

    // Minimum bet amount config
    this.router.get(
      "/min-wallet",
      protect,
      walletController.getMinWallet
    );

    this.router.put(
      "/min-wallet",
      protect,
      validate(updateMinWalletSchema),
      walletController.updateMinWallet
    );

    // Today's wallet balance (sum of latest balance per user as of a date)
    this.router.get(
      "/todays-balance",
      protect,
      validate({ query: todaysBalanceQuerySchema }),
      walletController.getTodaysBalance
    );

    // ---------- SLICE D: Live-feedback validators ----------
    // Both are GET because they are read-only and safe to debounce/cache.

    this.router.get(
      "/deposit/check-transaction-id",
      protect,
      validate({ query: checkTransactionIdSchema }),
      walletController.checkTransactionId
    );

    this.router.get(
      "/deposit/check-recent-duplicate",
      protect,
      validate({ query: checkRecentDuplicateSchema }),
      walletController.checkRecentDuplicate
    );
  }
}

module.exports = new WalletRouter().router;
