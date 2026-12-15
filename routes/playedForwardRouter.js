const express = require("express");
const protect = require("../middleware/protect");
const validate = require("../middleware/validate");
const playedForwardController = require("../controllers/playedForwardController");
const { listQuery } = require("../validators/playedForwardValidators");

const router = express.Router();

router.use(protect);

// Reports -> Played Forward (read only)
router.get("/matches", playedForwardController.getMatches);
router.get("/list", validate({ query: listQuery }), playedForwardController.getList);

module.exports = router;
