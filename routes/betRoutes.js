const express = require("express");
const protect = require("../middleware/protect");
const betController = require("../controllers/betController");

const router = express.Router();

router.use(protect);

router.get("/match-bets/:matchId", betController.getMatchBets);
router.get("/total-bet-amount/:matchId", betController.getTotalBetAmount);
router.get("/list", betController.getBetList);
router.get("/search-matches", betController.searchMatches);
router.post("/cancel-bet", betController.cancelBet);

module.exports = router;
