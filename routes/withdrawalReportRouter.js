const express = require('express');
const router  = express.Router();
const protect  = require('../middleware/protect');
const validate = require('../middleware/validate');
const { listQuery } = require('../validators/withdrawalReportValidators');
const withdrawalReportController = require('../controllers/withdrawalReportController');

router.get('/summary', protect, validate({ query: listQuery }), (req, res, next) =>
  withdrawalReportController.getSummary(req, res, next)
);

router.get('/list', protect, validate({ query: listQuery }), (req, res, next) =>
  withdrawalReportController.getList(req, res, next)
);

module.exports = router;
