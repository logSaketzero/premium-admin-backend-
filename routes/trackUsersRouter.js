const express = require("express");
const trackUsersController = require("../controllers/trackUsersController");
const protect = require("../middleware/protect");
const requirePermission = require("../middleware/requirePermission");

const router = express.Router();

// 🔹 APPLY MIDDLEWARE TO ALL ROUTES BELOW
router.use(protect);

// Track Users has its own right (Manage Admin User > Rights > "Track Users > Full Access").
// It does NOT include the Register User list: opening a card needs register_users_* as well,
// which the Register User endpoints check themselves.
const canTrackUsers = requirePermission("track_users_access");

// 🔹 DASHBOARD: ACCOUNT TOTALS, FIVE CATEGORY COUNTS, NEVER-PLAYED COUNT
router.get("/summary", canTrackUsers, trackUsersController.getSummary);

// 🔹 REBUILD THE ACTIVITY SNAPSHOT NOW (dashboard "Refresh" button)
router.post("/refresh", canTrackUsers, trackUsersController.refresh);

module.exports = router;
