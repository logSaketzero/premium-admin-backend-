const express = require("express");
const router = express.Router();

const withdrawalReqController = require("../controllers/withdrawalReqController");
const protect = require("../middleware/protect");
// const superadmins = require("../middleware/superadmins");
const createUploader = require("../middleware/uploads");
// Uploader for transfer screenshots
const transferUpload = createUploader("withdrawal");

// Cancel: the reason is required, a screenshot is optional. It is saved in the same folder as the transfer
// screenshots and in the same column (screen_short), so the user's Withdrawal Status page shows it in its
// Screenshort column. A request with no file (the old JSON call) passes through untouched. A file of the
// wrong type or of 2 MB or more is answered with a clear message instead of an error page.
const cancelUpload = (req, res, next) => {
  transferUpload.single("screen_short")(req, res, (error) => {
    if (!error) return next();
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "The screenshot must be smaller than 2 MB."
        : error.message || "The screenshot could not be uploaded.";
    return res.status(400).json({ success: false, message });
  });
};


// Listing
router.get("/", protect, withdrawalReqController.getWithdrawalList);
router.get("/list", protect, withdrawalReqController.getWithdrawalList);
router.get("/archive-list", protect, withdrawalReqController.getArchWithReq);
router.get("/arch-with-req", protect, withdrawalReqController.getArchWithReq);
router.get("/admin-list", protect, withdrawalReqController.getWithdrawalAdminList);
router.get("/full-access-admins", protect, withdrawalReqController.getFullAccessAdmins);
router.get(
  "/allow-users-to-bet",
  protect,
  withdrawalReqController.getAllowedBetUsers
);

// Assignment
router.post("/assign", protect, withdrawalReqController.assignWithdrawal);
router.post("/unassign", protect, withdrawalReqController.unassignWithdrawal);
router.post("/bulk-assign", protect, withdrawalReqController.bulkAssign);
router.post("/assign-selected", protect, withdrawalReqController.assignSelected);

// Bulk Checkbox Actions
router.post("/archive-selected", protect, withdrawalReqController.archiveSelected);
router.post("/unarchive-selected", protect, withdrawalReqController.unarchiveSelected);

// Info
router.get("/info/:id", protect, withdrawalReqController.getWithdrawalInfo);

// Cancel
router.patch("/cancel/:id", protect, cancelUpload, withdrawalReqController.cancelWithdrawalRequest);

// Transfer
router.get("/transfer/:id", protect, withdrawalReqController.getTransferInfo);
router.get("/duplicate-users/:id", protect, withdrawalReqController.getDuplicateUsers);

// Toggle bet allowed and in_process
router.patch("/toggle-bet/:id",protect,withdrawalReqController.toggleBetStatus);
router.patch("/highlight-row/:id",protect,withdrawalReqController.highlightRowRed);
router.patch("/toggle-archive/:id", protect, withdrawalReqController.toggleArchiveWithReq);
router.post("/transfer",protect,transferUpload.single("screen_short"),withdrawalReqController.transferWithdrawal);

module.exports = router;
