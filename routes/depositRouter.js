const express = require('express');
const router = express.Router();

const depositController = require('../controllers/depositController');

const protect = require('../middleware/protect');

router.get(
  '/deposit-list',
  protect,
  depositController.getDepositList
);

router.get(
  '/deposit-users-dropdown',
  protect,
  depositController.getDepositUsersDropdown
);

// --- Deposit Approval Routes ---

router.post(
  '/verify',
  protect,
  depositController.verify
);

router.post(
  '/verify-all',
  protect,
  depositController.verifyAll
);

router.get(
  '/:depositId/approvers',
  protect,
  depositController.getApprovers
);

module.exports = router;
