const express = require("express");
const router = express.Router();
const protect = require("../middleware/protect");
const transferHistoryController = require("../controllers/transferHistoryController");

// Protect all routes with authentication middleware
router.use(protect);

// GET /api/admin/transfer-history — Get paginated transfer history
router.get("/", transferHistoryController.getTransferHistory);

module.exports = router;
