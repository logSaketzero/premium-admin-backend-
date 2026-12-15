const express = require("express");
const router = express.Router();

const contactController = require("../controllers/contactController");
const protect = require("../middleware/protect");

router.use(protect);

router.patch("/update-contact-info",contactController.updateContactDetails);

router.get("/get-contact-info" ,contactController.getContactDetails);

module.exports = router;
