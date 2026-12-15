// routes/testimonialRouter.js

const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const testimonialController = require("../controllers/testimonialController");

router.use(protect);

router.get(
  "/testimonial-list",
  testimonialController.getAllTestimonials
);

router.delete(
  "/delete-testimonial/:id",
  testimonialController.deleteTestimonial
);

module.exports = router;