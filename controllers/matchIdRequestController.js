const matchIdRequestService = require("../services/matchIdRequestService");

class MatchIdRequestController {
  // GET /api/match-id-request — Fetch all pending match ID requests (paginated)
  async getMatchIdRequests(req, res, next) {
    try {
      const result = await matchIdRequestService.getMatchIdRequests(req.query);
      return res.status(200).json(result);
    } catch (error) {
      console.error("MatchIdRequestController.getMatchIdRequests Error =>", error);
      return next(error);
    }
  }

  // GET /api/match-id-request/filter — Fetch filtered pending match ID requests (paginated)
  async filterMatchIdRequests(req, res, next) {
    try {
      const result = await matchIdRequestService.getMatchIdRequests(req.query);
      return res.status(200).json(result);
    } catch (error) {
      console.error("MatchIdRequestController.filterMatchIdRequests Error =>", error);
      return next(error);
    }
  }

  // PATCH /api/match-id-request/cancel/:id — Cancel/reject a match ID request
  cancelMatchIdReq = async (req, res, next) => {
    try {
      const { id } = req.params;
      const { cancel_reason } = req.body;
      const adminId = req.user?.id;

      const result = await matchIdRequestService.cancelMatchIdReq(id, cancel_reason, adminId);

      const statusCode = result.success ? 200 : 400;
      return res.status(statusCode).json(result);
    } catch (error) {
      console.error("MatchIdRequestController.cancelMatchIdReq Error =>", error);
      return next(error);
    }
  };

  // POST /api/match-id-request/approve — Approve a match ID request
  approveMatchIdReq = async (req, res, next) => {
    try {
      const adminId = req.user?.id;
      const result = await matchIdRequestService.approveMatchIdReq(req.body, adminId);

      const statusCode = result.success ? 200 : 400;
      return res.status(statusCode).json(result);
    } catch (error) {
      console.error("MatchIdRequestController.approveMatchIdReq Error =>", error);
      return next(error);
    }
  };

  // POST /api/match-id-request/check-wallet — Pre-approval wallet & risk check
  checkWalletBalance = async (req, res, next) => {
    try {
      const result = await matchIdRequestService.checkWalletBalance(req.body);
      return res.status(200).json(result);
    } catch (error) {
      console.error("MatchIdRequestController.checkWalletBalance Error =>", error);
      return next(error);
    }
  };
}

module.exports = new MatchIdRequestController();
