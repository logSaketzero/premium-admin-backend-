const express = require("express");
const usersStatticsController = require("../controllers/usersStatticsController");
const protect = require("../middleware/protect");

const router = express.Router();

// 🔹 APPLY MIDDLEWARE TO ALL ROUTES BELOW
router.use(protect);

// 🔹 GET USER STATISTICS FILTER
router.get("/filter", usersStatticsController.userStatisticsFilter);

module.exports = router;
