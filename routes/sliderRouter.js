const express = require("express");
const sliderController = require("../controllers/sliderController");
const protect = require("../middleware/protect");

const router = express.Router();

router.use(protect);

router.get("/slider-list", sliderController.getAllSliders);
router.delete("/delete-slider/:id", sliderController.deleteSlider);

module.exports = router;