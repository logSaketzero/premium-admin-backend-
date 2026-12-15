const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const validate = require("../middleware/validate");

const coinReportController = require("../controllers/coinReportController");
const { listingQuerySchema } = require("../validators/coinReportValidators");

router.use(protect);

// Single endpoint returning rows + summary totals + pagination
router.get(
  "/listing",
  validate({ query: listingQuerySchema }),
  coinReportController.getListing
);

module.exports = router;
