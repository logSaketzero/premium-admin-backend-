const express = require('express');

const router = express.Router();

const protect = require('../middleware/protect');

const depositStatusController = require('../controllers/depositStatusController');

router.patch(
  '/deposit-change-status',protect,(req, res, next) =>
    depositStatusController.changeStatus(req, res, next)
);

module.exports = router;