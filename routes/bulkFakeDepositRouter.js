const express = require('express');

const router = express.Router();

const protect = require('../middleware/protect');

const bulkFakeDepositController = require('../controllers/bulkFakeDepositController');

router.patch(
  '/bulk-fake-deposit',
  protect,
  bulkFakeDepositController.updateBulkFakeDeposit
);

module.exports = router;