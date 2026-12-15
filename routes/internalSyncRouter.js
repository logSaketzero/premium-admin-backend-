const express = require("express");
const internalSyncAuth = require("../middleware/internalSyncAuth");
const controller = require("../controllers/internalSyncController");

const router = express.Router();
router.use(internalSyncAuth);
router.post("/team", controller.team);
router.post("/match", controller.match);

module.exports = router;
