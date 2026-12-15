const transferRequestService = require("../services/transferRequestService");

class TransferRequestController {
  // GET /api/admin/transfer-request - Fetch all pending transfer requests (paginated, filtered)
  async getTransferRequests(req, res, next) {
    try {
      const result = await transferRequestService.getTransferRequests(req.query);
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.getTransferRequests Error =>", error);
      return next(error);
    }
  }
  // GET /api/admin/transfer-request/count-pending - Count all pending transfer requests
  async getPendingTransferRequestCount(req, res, next) {
    try {
      const result = await transferRequestService.getPendingTransferRequestCount();
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.getPendingTransferRequestCount Error =>", error);
      return next(error);
    }
  }
  // GET /api/admin/transfer-request/:id - Fetch transfer request details & chat history
  async getTransferDetails(req, res, next) {
    try {
      const result = await transferRequestService.getTransferDetails(req.params.id);
      if (!result.success) {
        return res.status(404).json(result);
      }
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.getTransferDetails Error =>", error);
      return next(error);
    }
  }

  // GET /api/admin/transfer-request/user-support-chats/:userId - Fetch last 6 support chats for user
  async getUserSupportChats(req, res, next) {
    try {
      const result = await transferRequestService.getUserSupportChats(req.params.userId);
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.getUserSupportChats Error =>", error);
      return next(error);
    }
  }

  // POST /api/admin/transfer-request/user-support-chats/send - Insert support chat message into tbl_support_chats
  async sendUserSupportChat(req, res, next) {
    try {
      const { user_id, message, remarks } = req.body;
      const admin_id = req.body.admin_id || (req.user && req.user.id) || 1;
      const chatMessage = message || remarks;

      if (!user_id || !chatMessage) {
        return res.status(400).json({
          success: false,
          message: "user_id and message are required"
        });
      }

      const result = await transferRequestService.sendUserSupportChat({
        user_id,
        admin_id,
        message: chatMessage
      });
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.sendUserSupportChat Error =>", error);
      return next(error);
    }
  }

  // POST /api/admin/transfer-request/check-wallet - Check wallet balance and risk factors
  async checkWalletBalance(req, res, next) {
    try {
      const result = await transferRequestService.checkWalletBalance(req.body.transfer_id);
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.checkWalletBalance Error =>", error);
      return next(error);
    }
  }

  // POST /api/admin/transfer-request/release - The admin closed the approve pop-up without deciding
  async releaseTransferRequest(req, res, next) {
    try {
      const result = await transferRequestService.releaseTransferRequest(req.body.transfer_id);
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.releaseTransferRequest Error =>", error);
      return next(error);
    }
  }

  // POST /api/admin/transfer-request/approve - Approve a pending transfer request
  async approveTransferRequest(req, res, next) {
    try {
      const { transfer_id, match_username, match_id_req_id } = req.body;
      const adminId = req.user.id;
      const result = await transferRequestService.approveTransferRequest(
        transfer_id,
        adminId,
        match_username,
        match_id_req_id
      );
      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.approveTransferRequest Error =>", error);
      return next(error);
    }
  }

  // POST /api/admin/transfer-request/reject - Reject a pending transfer request
  async rejectTransferRequest(req, res, next) {
    try {
      const { transfer_id, cancel_reason } = req.body;
      const adminId = req.user.id;
      const result = await transferRequestService.rejectTransferRequest(transfer_id, adminId, cancel_reason);
      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.status(200).json(result);
    } catch (error) {
      console.error("TransferRequestController.rejectTransferRequest Error =>", error);
      return next(error);
    }
  }
}

module.exports = new TransferRequestController();
