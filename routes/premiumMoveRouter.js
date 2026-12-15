// Receives users from the Gaming Helper admin server (see premiumMove/). Mounted in app.js before the normal body
// parser, because a batch of rows is bigger than a normal request.
const express = require("express");
const auth = require("../middleware/premiumMoveAuth");
const controller = require("../controllers/premiumMoveController");

const router = express.Router();
router.use(auth);

const json = express.json({ limit: "5mb" });
router.post("/begin", json, controller.begin);
router.post("/rows", json, controller.rows);
router.post("/verify", json, controller.verify);
router.post("/activate", json, controller.activate);
router.post("/abort", json, controller.abort);
router.post("/file", express.raw({ type: "application/octet-stream", limit: "20mb" }), controller.file);

module.exports = router;
