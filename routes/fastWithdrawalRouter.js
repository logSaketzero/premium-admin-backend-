const express = require("express");
const protect = require("../middleware/protect");
const validate = require("../middleware/validate");
const { updateBody } = require("../validators/fastWithdrawalValidators");
const fastWithdrawalController = require("../controllers/fastWithdrawalController");

const router = express.Router();

router.use(protect);

router.get("/", fastWithdrawalController.get);
router.post("/update", validate({ body: updateBody }), fastWithdrawalController.update);

module.exports = router;
