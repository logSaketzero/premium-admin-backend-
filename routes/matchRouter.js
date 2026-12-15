// routes/matchRouter.js

const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const matchController = require("../controllers/matchController");

router.use(protect);

router.get("/manage-team/team-list", matchController.getAllMatches);
router.patch("/manage-team/change-status/:id", matchController.changeStatus);
router.patch("/manage-team/archive/:id", matchController.archiveTeam);
router.get("/manage-team/list", matchController.getTeamListing);
router.delete("/manage-team/delete/:id", matchController.deleteTeam);

module.exports = router;