const express = require("express");
const protect = require("../middleware/protect");
const validate = require("../middleware/validate");
const { updateBody } = require("../validators/websiteModeValidators");
const websiteModeController = require("../controllers/websiteModeController");

const router = express.Router();

router.use(protect);

router.get("/status", websiteModeController.getStatus);
router.post("/update", validate({ body: updateBody }), websiteModeController.updateStatus);

module.exports = router;
