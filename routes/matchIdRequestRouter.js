const express = require("express");
const router = express.Router();
const protect = require("../middleware/protect");
const matchIdRequestController = require("../controllers/matchIdRequestController");

// Apply authentication protection middleware
router.use(protect);

// GET /api/match-id-request — List all pending match ID requests
router.get("/", matchIdRequestController.getMatchIdRequests);

// GET /api/match-id-request/filter — List pending match ID requests with optional filters
router.get("/filter", matchIdRequestController.filterMatchIdRequests);

// PATCH /api/match-id-request/cancel/:id — Cancel/reject a match ID request
router.patch("/cancel/:id", matchIdRequestController.cancelMatchIdReq);

// POST /api/match-id-request/approve — Approve a match ID request
router.post("/approve", matchIdRequestController.approveMatchIdReq);

// POST /api/match-id-request/check-wallet — Pre-approval wallet & risk check
router.post("/check-wallet", matchIdRequestController.checkWalletBalance);

module.exports = router;
