const express = require("express");
const authController = require("../controllers/authController");
const protect = require("../middleware/protect");

const router = express.Router();

// 🔹 PUBLIC ROUTES (no token required)
router.post("/login", authController.login);
router.post("/refresh-token", authController.refreshToken);
router.post("/logout", authController.logout);

// 🔹 APPLY MIDDLEWARE TO ALL ROUTES BELOW
router.use(protect);

// 🔹 PROTECTED ROUTES
router.post("/change-password", authController.changePassword);

router.get("/me", authController.getMe);

module.exports = router;