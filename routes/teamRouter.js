// routes/teamRouter.js

const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const teamController = require("../controllers/teamController");
const createUploader = require("../middleware/uploads");

// Create uploader for team logos folder
const teamUpload = createUploader("team");

router.use(protect);

// Add team with optional image upload
router.post(
  "/add-team",
  teamUpload.single("team_logo"),
  teamController.addTeam
);

// Edit team with optional image upload
router.put(
  "/edit-team/:teamId",
  teamUpload.single("team_logo"),
  teamController.editTeam
);

module.exports = router;
