const express = require("express");
const protect = require("../middleware/protect");
const bettingMailController = require("../controllers/bettingMailController");

const router = express.Router();

router.use(protect);

router.get("/current", bettingMailController.getCurrentThreshold);
router.put("/create", bettingMailController.createBettingMail);

module.exports = router;
