const express = require("express");
const protect = require("../middleware/protect");
const validate = require("../middleware/validate");
const winnerController = require("../controllers/winnerController");
const { listQuery, winIdParam, winnerUsersQuery, matchIdParam, addWinnerBody, betStatusBody, updateWinnerBody } = require("../validators/winnerValidators");

const router = express.Router();

router.use(protect);

// CI3 source: superadmin/Winner::filter (listing)
router.get("/list", validate({ query: listQuery }), winnerController.getWinners);

// CI3 source: superadmin/Winner::wlist (users credited for a winner row)
router.get("/users/:winId", validate({ params: winIdParam, query: winnerUsersQuery }), winnerController.getWinnerUsers);

// CI3 source: Bet_model::getMatchData (matches available for winner selection)
router.get("/matches", winnerController.getMatchesForWinner);

// CI3 source: Winner::getMatchByTeam (AJAX — teams + timing for a match)
router.get("/match-teams/:matchId", validate({ params: matchIdParam }), winnerController.getMatchTeams);

// CI3 source: Winner::save_winner
router.post("/add", validate({ body: addWinnerBody }), winnerController.addWinner);

// CI3 source: Winner::add (reads tbl_bet_on_off) + Winner::update_betOnOff
router.get("/bet-status", winnerController.getBetStatus);
router.post("/bet-status", validate({ body: betStatusBody }), winnerController.updateBetStatus);

// CI3 source: Winner::update (change winning team, reverse old credits + apply new)
router.put("/update/:winId", validate({ params: winIdParam, body: updateWinnerBody }), winnerController.updateWinner);

// CI3 source: Winner::resetmatch (reverse all credits, delete winner row)
router.post("/reset/:winId", validate({ params: winIdParam }), winnerController.resetWinner);

// CI3 source: Winner::archive (soft-delete: sets archive='1')
router.post("/archive/:winId", validate({ params: winIdParam }), winnerController.archiveWinner);

module.exports = router;
