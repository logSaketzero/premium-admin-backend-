const express = require("express");
const protect = require("../middleware/protect");
const router = express.Router();

const PermissionController = require("../controllers/permissionController");

// Get all permissions (or checklist with admin_id query param)
router.get("/listing", protect, PermissionController.getAllPermissions);

// Get admin users list
router.get("/admin-users", protect, PermissionController.getAdminUsersList);

// Change admin status
router.patch("/change-status", protect, PermissionController.changeAdminStatus);

// Add admin user
router.post("/add-admin", protect, PermissionController.addAdmin);

// Edit admin user
router.put("/edit-admin", protect, PermissionController.editAdmin);

// Update admin permissions (bulk or single toggle)
router.post("/update-permissions", protect, PermissionController.updateAdminPermissions);

module.exports = router;