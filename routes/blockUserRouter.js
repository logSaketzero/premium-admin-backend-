const express = require("express");
const blockUserController = require("../controllers/blockUserController");
const protect = require("../middleware/protect");

const router = express.Router();

// Apply authentication middleware
router.use(protect);

// 🔹 GET BLOCKED USERS LIST (status = 0)
router.get("/list", blockUserController.getBlockUserList);
router.get("/", blockUserController.getBlockUserList);

module.exports = router;
