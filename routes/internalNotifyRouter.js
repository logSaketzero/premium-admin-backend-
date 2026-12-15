const express = require('express');
const router = express.Router();
const internalNotifyController = require('../controllers/InternalNotifyController');
const internalSecretGuard = require('../helpers/internalSecretGuard');

router.post('/', internalSecretGuard, (req, res) => internalNotifyController.handle(req, res));

module.exports = router;
