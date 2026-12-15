const transferRequestModel = require("../models/transferRequestModel");
const matchIdRequestModel = require("../models/matchIdRequestModel");

class TransferRequestService {
  /**
   * Fetch pending transfer requests with optional filters and pagination.
   *
   * @param {Object} params - Query params from the request
   * @returns {Promise<Object>}
   */
  async getTransferRequests(params = {}) {
    const page   = parseInt(params.page   || 1,  10);
    const limit  = parseInt(params.limit  || 10, 10);
    const offset = (page - 1) * limit;

    const byUser = params.by_user || null;
    const siteId = params.site_id || null;

    const [data, total] = await Promise.all([
      transferRequestModel.getTransferRequests({ byUser, siteId, limit, offset }),
      transferRequestModel.countTransferRequests(byUser, siteId)
    ]);

    return {
      success: true,
      message: "Transfer requests fetched successfully",
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Count all pending transfer requests.
   *
   * @returns {Promise<Object>}
   */
  async getPendingTransferRequestCount() {
    const total = await transferRequestModel.countTransferRequests();

    return {
      success: true,
      message: "Pending transfer request count fetched successfully",
      data: {
        total
      }
    };
  }

  async getTransferDetails(id) {
    const transfer = await transferRequestModel.getTransferById(id);
    if (!transfer) {
      return { success: false, message: "Transfer request not found" };
    }
    const chatMessages = await transferRequestModel.getUserSupportChats(transfer.user_id);
    return {
      success: true,
      message: "Transfer details retrieved successfully",
      data: {
        transfer,
        chatMessages
      }
    };
  }

  /**
   * Fetch user support chats API.
   *
   * @param {number} userId
   * @returns {Promise<Object>}
   */
  async getUserSupportChats(userId) {
    const chats = await transferRequestModel.getUserSupportChats(userId);
    return {
      success: true,
      message: "User support chats retrieved successfully",
      data: chats
    };
  }

  /**
   * Send a user support chat message directly to tbl_support_chats.
   *
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async sendUserSupportChat(data) {
    const chat = await transferRequestModel.sendUserSupportChat(data);
    return {
      success: true,
      message: "User support chat message sent successfully",
      data: chat
    };
  }

  /**
   * Pre-approval wallet and risk validation check.
   *
   * @param {number} transferId
   * @returns {Promise<Object>}
   */
  async checkWalletBalance(transferId) {
    if (!transferId) {
      return { status: false, msg: "Transfer ID is required" };
    }

    const transfer = await transferRequestModel.getTransferById(transferId);
    if (!transfer) {
      return { status: false, msg: "Transfer request not found" };
    }

    // The user may have cancelled (or someone already dealt with it) since the list was loaded.
    if (transfer.status !== "pending") {
      return {
        status: false,
        cancelled: transfer.status === "cancel",
        msg: transfer.status === "cancel"
          ? "This request has been cancelled by the user."
          : `This request is already ${transfer.status}.`
      };
    }

    // 1. Wallet balance check (only for app_to_id)
    if (transfer.transfer_mode === "app_to_id") {
      const wallet = await matchIdRequestModel.getWalletBalance(transfer.user_id);
      if (wallet < Number(transfer.amount)) {
        return {
          status: false,
          msg: "Insufficient Wallet Balance!"
        };
      }
    }

    // 2. Deposit risk check (using optimized checkDepositRisk query)
    const risk = await matchIdRequestModel.checkDepositRisk(
      transfer.user_id,
      transfer.transfer_mode
    );

    // 3. Mark in_process flags
    const marked = await matchIdRequestModel.markInProcess(transfer.match_id_req_id || null, transferId);
    if (!marked) {
      // Cancelled by the user between the check above and now.
      return {
        status: false,
        cancelled: true,
        msg: "This request has been cancelled by the user."
      };
    }

    return {
      status: true,
      risk
    };
  }

  /** The admin closed the approve pop-up without deciding: the user may cancel the request again. */
  async releaseTransferRequest(transferId) {
    if (!transferId) return { success: false, message: "Transfer ID is required" };
    await matchIdRequestModel.releaseInProcess(transferId);
    return { success: true };
  }

  /**
   * Approve a transfer request directly.
   *
   * @param {number} transferId
   * @param {number} adminId
   * @returns {Promise<Object>}
   */
  async approveTransferRequest(transferId, adminId, matchUsername = null, matchIdReqId = null) {
    const transfer = await transferRequestModel.getTransferById(transferId);

    if (!transfer) {
      return {
        success: false,
        message: "Transfer request not found"
      };
    }

    if (transfer.match_id_req_id && transfer.has_match_user_id === 0) {
      return {
        success: false,
        message: "Please grant Match ID before approving this transfer."
      };
    }

    await transferRequestModel.approveTransferRequest(transferId, adminId, matchUsername, matchIdReqId || transfer.match_id_req_id);
    return {
      success: true,
      message: "Transfer request approved successfully"
    };
  }

  /**
   * Reject a transfer request directly.
   *
   * @param {number} transferId
   * @param {number} adminId
   * @param {string} reason
   * @returns {Promise<Object>}
   */
  async rejectTransferRequest(transferId, adminId, reason) {
    if (!reason || !reason.trim()) {
      return { success: false, message: "Rejection reason is required" };
    }
    await transferRequestModel.rejectTransferRequest(transferId, adminId, reason.trim());
    return {
      success: true,
      message: "Transfer request rejected successfully"
    };
  }
}

module.exports = new TransferRequestService();
