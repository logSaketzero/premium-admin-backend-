const express = require("express");
const homeSliderController = require("../controllers/homeSliderController");
const protect = require("../middleware/protect");
const createUploader = require("../middleware/uploads");

const router = express.Router();
const upload = createUploader("slider");

router.post(
  "/add-slider",
  upload.single("slider"),
  protect,
  homeSliderController.addSlider
);

router.put(
  "/edit-slider/:id",
  upload.single("slider"),
  protect,
  homeSliderController.updateSlider
);

module.exports = router;
