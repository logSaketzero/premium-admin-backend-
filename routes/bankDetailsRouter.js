const express    = require('express');
const router     = express.Router();
const protect    = require('../middleware/protect');
const validate   = require('../middleware/validate');
const requirePermission = require('../middleware/requirePermission');
const { bodySchema, statusBody, blockBody } = require('../validators/bankDetailsValidators');
const bankDetailsController = require('../controllers/bankDetailsController');
const createUploader = require('../middleware/uploads');

const qrUpload = createUploader('deposit_qr_code');

router.get('/list', protect, (req, res, next) =>
  bankDetailsController.list(req, res, next)
);

router.post('/add', protect, qrUpload.single('qr_code'), validate({ body: bodySchema }), (req, res, next) =>
  bankDetailsController.create(req, res, next)
);

router.put('/update/:id', protect, qrUpload.single('qr_code'), validate({ body: bodySchema }), (req, res, next) =>
  bankDetailsController.update(req, res, next)
);

router.patch('/status/:id', protect, validate({ body: statusBody }), (req, res, next) =>
  bankDetailsController.updateStatus(req, res, next)
);

// Block / unblock a record. A blocked record cannot be edited, switched Active/Inactive or deleted
// until it is unblocked. Needs the manage_bank_details_block-unblock right (super admins always pass).
router.patch('/block/:id', protect, requirePermission('manage_bank_details_block-unblock'), validate({ body: blockBody }), (req, res, next) =>
  bankDetailsController.setBlocked(req, res, next)
);

router.delete('/delete/:id', protect, (req, res, next) =>
  bankDetailsController.remove(req, res, next)
);

module.exports = router;
