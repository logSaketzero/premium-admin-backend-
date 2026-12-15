const express = require('express');

const router = express.Router();

const protect = require('../middleware/protect');
const validate = require('../middleware/validate');
const { listQuery } = require('../validators/fakeDepositValidators');
const fakeDepositController = require('../controllers/fakeDepositController');

router.get('/fake-deposit-list', protect, validate({ query: listQuery }), (req, res, next) => fakeDepositController.getList(req, res, next));

router.post('/fake-deposit-action', protect, (req, res, next) => fakeDepositController.fakeDepositAction(req, res, next));

router.post('/wallet-zero-chkbox', protect, (req, res, next) => fakeDepositController.walletZeroChkbox(req, res, next));

module.exports = router;