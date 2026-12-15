const express = require("express");
const router = express.Router();
const protect = require("../middleware/protect");
const checkBalanceController = require("../controllers/checkBalanceController");

// Apply authentication middleware
router.use(protect);

// GET /api/check-balance - List morning balance differences
router.get("/", checkBalanceController.getBalances);

// GET /api/check-balance/total - Get total approved morning balance
router.get("/total", checkBalanceController.getTotalBalance);

// POST /api/check-balance/approve - Approve a morning balance difference
router.post("/approve", checkBalanceController.approveDifference);

module.exports = router;
