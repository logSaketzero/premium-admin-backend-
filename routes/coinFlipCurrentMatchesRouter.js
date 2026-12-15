const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const validate = require("../middleware/validate");

const coinFlipCurrentMatchesController = require("../controllers/coinFlipCurrentMatchesController");
const { idParam, updateMatchSchema } = require("../validators/coinFlipCurrentMatchesValidators");

router.use(protect);

// Listing -- match metadata only
router.get("/listing", coinFlipCurrentMatchesController.getListing);

// Live stats -- head / tail / bet count for a single match (3s poll)
router.get("/:id/stats", validate({ params: idParam }), coinFlipCurrentMatchesController.getStats);

// Past results in the same copyof series (for the edit dialog badges)
router.get("/:id/past-results", validate({ params: idParam }), coinFlipCurrentMatchesController.getPastResults);

// Edit form prefill
router.get("/:id", validate({ params: idParam }), coinFlipCurrentMatchesController.getById);

// Update editable fields
router.put("/:id", validate({ params: idParam, body: updateMatchSchema }), coinFlipCurrentMatchesController.update);

// Hard delete (matches CI3 deletes())
router.delete( "/:id", validate({ params: idParam }), coinFlipCurrentMatchesController.remove);

module.exports = router;