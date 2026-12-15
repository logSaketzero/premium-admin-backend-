const express = require("express");
const protect = require("../middleware/protect");
const requirePermission = require("../middleware/requirePermission");
const validate = require("../middleware/validate");
const { updateBody } = require("../validators/ocrSettingValidators");
const ocrSettingController = require("../controllers/ocrSettingController");

const router = express.Router();

// Needs the "OCR Engine > Full Access" right (ocr_engine_access), for reading as well as changing.
// Super admins always pass; nobody else has it unless a super admin granted it in the rights screen
// (and only super admins can grant it). This is the real check - the admin panel only hides the page.
router.use(protect);
router.use(requirePermission("ocr_engine_access"));

router.get("/", ocrSettingController.get);
router.put("/", validate({ body: updateBody }), ocrSettingController.update);

module.exports = router;
