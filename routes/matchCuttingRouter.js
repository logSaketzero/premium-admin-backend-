const express = require('express');
const router = express.Router();
const protect = require('../middleware/protect');
const controller = require('../controllers/matchCuttingController');

router.get('/search-matches', protect, (req, res, next) => controller.searchMatches(req, res, next));
router.get('/cut-matches', protect, (req, res, next) => controller.getCutMatches(req, res, next));
router.post('/filter', protect, (req, res, next) => controller.performCut(req, res, next));
router.get('/preview-undo/:matchId', protect, (req, res, next) => controller.previewUndo(req, res, next));
router.post('/save-undo', protect, (req, res, next) => controller.saveUndo(req, res, next));

module.exports = router;
