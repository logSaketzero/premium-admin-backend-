const express    = require('express');
const router     = express.Router();
const protect    = require('../middleware/protect');
const validate   = require('../middleware/validate');
const { saveBody } = require('../validators/addWdValidators');
const addWdController = require('../controllers/addWdController');
const createUploader  = require('../middleware/uploads');

const screenshotUpload = createUploader('add_wd_screenshots');

router.get('/list', protect, (req, res, next) =>
  addWdController.list(req, res, next)
);

router.get('/user-balance/:userId', protect, (req, res, next) =>
  addWdController.getUserBalance(req, res, next)
);

router.post('/save', protect, screenshotUpload.single('screenshot'), validate({ body: saveBody }), (req, res, next) =>
  addWdController.save(req, res, next)
);

module.exports = router;
