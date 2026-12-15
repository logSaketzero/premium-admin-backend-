const express = require("express");
const router = express.Router();
const protect = require("../middleware/protect");
const pastMatchController = require("../controllers/pastMatchController");

router.use(protect);

router.get("/list", pastMatchController.getAllPastMatches);
router.patch("/reset-past-matches/:id", pastMatchController.resetPastMatches);
router.patch("/archive/:id", pastMatchController.archivePastMatch);
module.exports = router;
