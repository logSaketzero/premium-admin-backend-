const express = require("express");
const router = express.Router();
const protect = require("../middleware/protect");
const transferRequestController = require("../controllers/transferRequestController");

// Apply authentication protection middleware
router.use(protect);

// GET /api/admin/transfer-request - List all pending transfer requests
router.get("/", transferRequestController.getTransferRequests);

// GET /api/admin/transfer-request/count-pending - Count all pending transfer requests
router.get("/count-pending", transferRequestController.getPendingTransferRequestCount);
// POST /api/admin/transfer-request/check-wallet - Validate balance & check risk factors
router.post("/check-wallet", transferRequestController.checkWalletBalance);

// POST /api/admin/transfer-request/release - Admin closed the pop-up without deciding
router.post("/release", transferRequestController.releaseTransferRequest);

// POST /api/admin/transfer-request/approve - Approve a transfer request
router.post("/approve", transferRequestController.approveTransferRequest);

// POST /api/admin/transfer-request/reject - Reject a transfer request
router.post("/reject", transferRequestController.rejectTransferRequest);

// GET /api/admin/transfer-request/user-support-chats/:userId - Fetch last 6 support chats for user
router.get("/user-support-chats/:userId", transferRequestController.getUserSupportChats);

// POST /api/admin/transfer-request/user-support-chats/send - Send support chat message directly to tbl_support_chats
router.post("/user-support-chats/send", transferRequestController.sendUserSupportChat);

// GET /api/admin/transfer-request/:id - Get details + chat messages
router.get("/:id", transferRequestController.getTransferDetails);

module.exports = router;
