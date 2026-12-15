const matchIdRequestModel = require("../models/matchIdRequestModel");

class MatchIdRequestService {
  /**
   * Fetch pending match ID requests with optional filters and pagination.
   *
   * @param {Object} params - Query params from the request
   * @returns {Promise<Object>}
   */
  async getMatchIdRequests(params = {}) {
    const page   = parseInt(params.page   || 1,  10);
    const limit  = parseInt(params.limit  || 10, 10);
    const offset = (page - 1) * limit;

    const byUser = params.by_user || null;
    const siteId = params.site_id || null;

    const [data, total] = await Promise.all([
      matchIdRequestModel.getMatchIdRequests({ byUser, siteId, limit, offset }),
      matchIdRequestModel.countMatchIdRequests(byUser, siteId)
    ]);

    return {
      success: true,
      message: "Match ID requests fetched successfully",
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
   * Cancel (reject) a match ID request.
   *
   * @param {number} id        - Match ID request ID (from route param)
   * @param {string} reason    - Rejection reason
   * @param {number} adminId   - Admin user ID from session/token
   * @returns {Promise<Object>}
   */
  async cancelMatchIdReq(id, reason, adminId) {
    if (!id || isNaN(id)) {
      return { success: false, message: "Invalid request ID" };
    }

    if (!reason || reason.trim() === "") {
      return { success: false, message: "Reason is required!" };
    }

    // Fetch the match ID request
    const matchReq = await matchIdRequestModel.getMatchIdReqById(id);

    if (!matchReq) {
      return { success: false, message: "Match ID request not found" };
    }

    // Perform transactional rejection
    await matchIdRequestModel.cancelMatchIdReq({
      id: Number(id),
      adminId,
      reason: reason.trim(),
      matchReq
    });

    return {
      success: true,
      message: "Request Rejected Successfully!"
    };
  }

  /**
   * Approve a match ID request.
   *
   * @param {Object} body    - { req_id, user_id (match username), password }
   * @param {number} adminId - Admin user ID from session/token
   * @returns {Promise<Object>}
   */
  async approveMatchIdReq(body, adminId) {
    const { req_id, user_id: matchUsername, password: matchPassword } = body;

    if (!req_id || isNaN(req_id)) {
      return { success: false, message: "Invalid request ID" };
    }

    if (!matchUsername || matchUsername.trim() === "") {
      return { success: false, message: "Match username is required!" };
    }

    if (!matchPassword || matchPassword.trim() === "") {
      return { success: false, message: "Match password is required!" };
    }

    // Fetch the match ID request
    const req = await matchIdRequestModel.getMatchIdReqById(req_id);

    if (!req) {
      return { success: false, message: "Request Not Found!" };
    }

    if (req.status === "cancel") {
      return { success: false, message: "This request has been canceled by the user." };
    }

    // Get pending transfer request
    const transfer = await matchIdRequestModel.getPendingTransferRequest(req_id, req.user_id);

    // Perform transactional approval
    const result = await matchIdRequestModel.approveMatchIdReq({
      reqId: Number(req_id),
      adminId,
      matchUsername: matchUsername.trim(),
      matchPassword: matchPassword.trim(),
      req,
      transfer
    });

    if (!result.success) {
      return result; // e.g. Insufficient Wallet Balance
    }

    return {
      success: true,
      message: "Request Approved Successfully!"
    };
  }

  /**
   * Pre-approval wallet & deposit-risk check.
   * Called before opening the approve modal on the frontend.
   *
   * @param {Object} body - { transfer_id, req_id }
   * @returns {Promise<Object>} { status, msg?, risk? }
   */
  async checkWalletBalance(body) {
    const { transfer_id, req_id } = body;

    if (!transfer_id) {
      return { status: false };
    }

    // Fetch the transfer request
    const transfer = await matchIdRequestModel.getTransferById(transfer_id);

    if (!transfer) {
      return { status: false };
    }

    // Wallet balance check (only for app_to_id)
    if (transfer.transfer_mode === "app_to_id") {
      const wallet = await matchIdRequestModel.getWalletBalance(transfer.user_id);

      if (wallet < Number(transfer.amount)) {
        return {
          status: false,
          msg: "Insufficient Wallet Balance!"
        };
      }
    }

    // Deposit risk check
    const risk = await matchIdRequestModel.checkDepositRisk(
      transfer.user_id,
      transfer.transfer_mode
    );

    // Mark in_process flags
    await matchIdRequestModel.markInProcess(req_id || null, transfer_id);

    return {
      status: true,
      risk
    };
  }
}

module.exports = new MatchIdRequestService();
