const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const validate = require("../middleware/validate");

const coinFlipPastMatchesController = require("../controllers/coinFlipPastMatchesController");
const { idParam, listingQuerySchema, } = require("../validators/coinFlipPastMatchesValidators");

router.use(protect);

// Paginated listing with optional filters
router.get("/listing", validate({ query: listingQuerySchema }), coinFlipPastMatchesController.getListing);

// Winners for a past match (modal trigger)
router.get("/:id/winners", validate({ params: idParam }), coinFlipPastMatchesController.getWinners);

module.exports = router;
