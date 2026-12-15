const walletService = require("../services/walletService");

class WalletController {

  approveDeposit = async (req, res, next) => {
    try {

      const data = await walletService.approveDeposit(req);

      return res.status(200).json({
        success: true,
        message: "Deposit approved and wallet credited successfully.",
        data,
      });

    } catch (error) {
      return next(error);
    }
  };

  processWithdrawal = async (req, res, next) => {
    try {

      const data = await walletService.processWithdrawal(req);

      return res.status(200).json({
        success: true,
        message: "Withdrawal processed and wallet debited successfully.",
        data,
      });

    } catch (error) {
      return next(error);
    }
  };

  walletZero = async (req, res, next) => {
    try {

      const data = await walletService.walletZero(req);

      return res.status(200).json({
        success: true,
        message: data.block
          ? "Wallet zeroed and user blocked successfully."
          : "Wallet zeroed successfully.",
        data,
      });

    } catch (error) {
      return next(error);
    }
  };

  /* =================================================================
   | SLICE B: Wallet config & dashboards
   | ================================================================= */

  getMinWallet = async (_req, res, next) => {
    try {
      const data = await walletService.getMinWallet();
      return res.status(200).json({
        success: true,
        message: "Min wallet config fetched successfully.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  };

  updateMinWallet = async (req, res, next) => {
    try {
      const data = await walletService.updateMinWallet(req);
      return res.status(200).json({
        success: true,
        message: "Min wallet config updated successfully.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  };

  /* =================================================================
   | SLICE D: Live-feedback validators
   | ================================================================= */

  checkTransactionId = async (req, res, next) => {
    try {
      const data = await walletService.checkTransactionId(req);
      return res.status(200).json({
        success: true,
        message: data.exists
          ? "This transaction ID is already in use."
          : "Transaction ID is available.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  };

  checkRecentDuplicate = async (req, res, next) => {
    try {
      const data = await walletService.checkRecentDuplicate(req);
      return res.status(200).json({
        success: true,
        message: data.duplicate
          ? "Same amount was approved for this user in the last 10 minutes."
          : "No recent duplicate found.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  };

  getTodaysBalance = async (req, res, next) => {
    try {
      const data = await walletService.getTodaysBalance(req);
      return res.status(200).json({
        success: true,
        message: "Today's balance fetched successfully.",
        data,
      });
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = new WalletController();
