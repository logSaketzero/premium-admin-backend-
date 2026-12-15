const transferHistoryService = require("../services/transferHistoryService");

class TransferHistoryController {
  // GET /api/admin/transfer-history — Fetch paginated and filtered transfer history list
  async getTransferHistory(req, res, next) {
    try {
      const result = await transferHistoryService.getTransferHistory(req.query);
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferHistoryController.getTransferHistory Error =>", error);
      return next(error);
    }
  }
}

module.exports = new TransferHistoryController();
