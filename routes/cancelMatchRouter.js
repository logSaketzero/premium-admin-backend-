const express = require("express");
const protect = require("../middleware/protect");
const validate = require("../middleware/validate");
const cancelMatchController = require("../controllers/cancelMatchController");
const { idParam } = require("../validators/cancelMatchValidators");

const router = express.Router();

router.use(protect);

router.get("/list", cancelMatchController.getCancelMatches);
router.get("/users/:matchId", cancelMatchController.getCancelUsers);

// Mark a cancelled match as past (status = 2)
router.patch(
  "/:id/mark-as-past",
  validate({ params: idParam }),
  cancelMatchController.markAsPast
);

// Undo cancel: restore the match + reactivate bets + debit wallets/bonus
router.patch(
  "/:id/undo-cancel",
  validate({ params: idParam }),
  cancelMatchController.undoCancel
);

module.exports = router;
