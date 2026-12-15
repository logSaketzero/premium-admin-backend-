// routes/homeIntroductionRouter.js

const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const createUploader = require("../middleware/uploads");
const homeIntroductionController = require("../controllers/homeIntroductionController");

// Create uploader for introduction folder
const introductionUpload = createUploader("introduction");

router.use(protect);

router.get(
  "/introduction-list",
  homeIntroductionController.getAllIntroduction
);
router.delete(
  "/delete-introduction/:id",
  homeIntroductionController.deleteIntroduction
);
router.put(
  "/edit-introduction/:id",
  introductionUpload.single("introduction_image"),
  homeIntroductionController.editIntroduction
);

module.exports = router;