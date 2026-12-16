const express = require("express");
const controller = require("../controllers/premiumLevelController");
const protect = require("../middleware/protect");
const requirePermission = require("../middleware/requirePermission");

const router = express.Router();

router.use(protect);
// Manage Admin User > Rights > "Premium Members > Full Access" (super admins always have it).
router.use(requirePermission("premium_members_access"));

// Targets, withdrawal limits and benefits per level
router.get("/settings", controller.getSettings);
router.put("/settings", controller.saveSettings);
router.put("/benefits/:code", controller.setBenefit);

// Members, their month progress and history
router.get("/members", controller.list);
router.get("/members/:userId/history", controller.history);

// Premium log: every join, promotion and demotion, with the admin and the reason
router.get("/log", controller.log);

// Warn many members at once (this month)
router.post("/members/warn", controller.warnMany);

// warn | unwarn | demote | promote
router.post("/members/:userId/:action(warn|unwarn|demote|promote)", controller.change);

module.exports = router;
