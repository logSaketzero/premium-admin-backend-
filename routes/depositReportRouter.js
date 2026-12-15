const express = require('express');
const router  = express.Router();
const protect  = require('../middleware/protect');
const validate = require('../middleware/validate');
const { listQuery } = require('../validators/depositReportValidators');
const depositReportController = require('../controllers/depositReportController');

router.get('/list', protect, validate({ query: listQuery }), (req, res, next) =>
  depositReportController.getList(req, res, next)
);

router.get('/summary', protect, validate({ query: listQuery }), (req, res, next) =>
  depositReportController.getSummary(req, res, next)
);

module.exports = router;