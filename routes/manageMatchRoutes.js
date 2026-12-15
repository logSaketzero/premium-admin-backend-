const express = require("express");
const multer = require("multer");
const protect = require("../middleware/protect");
const manageMatchController = require("../controllers/manageMatchController");

const router = express.Router();
const formParser = multer();

router.use(protect);

router.get("/upcoming-matches",manageMatchController.getUpcomingMatches);
router.patch("/change-status/:id", protect, manageMatchController.changeStatus);
router.patch("/change-live-status/:id", protect, manageMatchController.changeLiveStatus);
router.get("/view-ratio/:matchId", manageMatchController.getMatchDetails);
router.post("/add-match", formParser.none(), manageMatchController.addMatch);
router.put("/edit-match/:id", formParser.none(), manageMatchController.updateMatch);
router.post("/mark-as-past/:id", manageMatchController.markAsPast);
router.patch("/cancel-match/:id", manageMatchController.cancelMatch);

module.exports = router;
