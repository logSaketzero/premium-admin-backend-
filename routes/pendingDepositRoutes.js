const protect = require("../middleware/protect");
const express = require('express');
const router = express.Router();
router.use(protect);


const pendingDepositController = require('../controllers/pendingDepositController');
router.get('/pending-deposits-withdrawal',pendingDepositController.pendingDepositsWithdrawal);


module.exports = router;