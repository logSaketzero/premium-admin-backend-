const express = require('express');
const router = express.Router();
const protect = require('../middleware/protect');
const validate = require('../middleware/validate');
const { listQuery } = require('../validators/depositLogValidators');
const depositLogController = require('../controllers/depositLogController');

router.get(
  '/list',
  protect,
  validate({ query: listQuery }),
  depositLogController.getLogs
);

module.exports = router;
