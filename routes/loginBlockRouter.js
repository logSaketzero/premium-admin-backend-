const express = require("express");
const loginBlockController = require("../controllers/loginBlockController");
const protect = require("../middleware/protect");
const requirePermission = require("../middleware/requirePermission");

const router = express.Router();

// Same permission as the Blocked users page: whoever may see blocked users may unblock a login block.
const canManage = requirePermission("register_users_block");

router.use(protect);

// GET /api/login-blocks?status=active|all&search=<ip or phone>&page=1&limit=20
router.get("/", canManage, loginBlockController.list);

// POST /api/login-blocks/unblock  { event_key, scope: "both" | "ip" | "phone" }
router.post("/unblock", canManage, loginBlockController.unblock);

module.exports = router;
