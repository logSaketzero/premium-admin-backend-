const express = require("express");
const protect = require("../middleware/protect");
const validate = require("../middleware/validate");
const negativeBalanceController = require("../controllers/negativeBalanceController");
const { listQuery } = require("../validators/negativeBalanceValidators");

const router = express.Router();

router.use(protect);

// CI3 source: superadmin/Winner::negative_balance_filter
router.get("/list", validate({ query: listQuery }), negativeBalanceController.getList);

module.exports = router;
