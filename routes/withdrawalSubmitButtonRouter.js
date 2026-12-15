const express = require("express");
const protect = require("../middleware/protect");
const validate = require("../middleware/validate");
const { idParam, updateBody, autoTimeBody } = require("../validators/withdrawalSubmitButtonValidators");
const withdrawalSubmitButtonController = require("../controllers/withdrawalSubmitButtonController");

const router = express.Router();

router.use(protect);

router.get("/list", withdrawalSubmitButtonController.getAll);
router.put("/update/:id", validate({ params: idParam, body: updateBody }), withdrawalSubmitButtonController.update);
router.put("/auto-time/:id", validate({ params: idParam, body: autoTimeBody }), withdrawalSubmitButtonController.updateAutoTime);

module.exports = router;
