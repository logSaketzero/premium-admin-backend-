const express = require('express');
const router = express.Router();
const protect = require('../middleware/protect');
const validate = require('../middleware/validate');
const requirePermission = require('../middleware/requirePermission');
const { addBody } = require('../validators/fraudBankDetailsValidators');
const controller = require('../controllers/fraudBankDetailsController');

const access = requirePermission('fraud_bank_details_access');

router.get('/list', protect, access, (req, res, next) => controller.list(req, res, next));

router.post('/add', protect, access, validate({ body: addBody }), (req, res, next) =>
  controller.add(req, res, next)
);

router.delete('/delete/:id', protect, access, (req, res, next) => controller.remove(req, res, next));

module.exports = router;
