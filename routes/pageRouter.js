// routes/pageRouter.js

const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const pageController = require("../controllers/pageController");

router.use(protect);

router.get(
  "/page-list",
  pageController.getAllPages
);

router.delete(
  "/delete-page/:id",
  pageController.deletePage
);

module.exports = router;