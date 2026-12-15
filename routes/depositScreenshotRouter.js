const express = require('express');
const router = express.Router();

const protect = require('../middleware/protect');

const depositScreenshotController = require('../controllers/depositScreenshotController');

router.get(
  '/deposit-screenshot/:id',
  protect,
  depositScreenshotController.getScreenshot
);

module.exports = router;