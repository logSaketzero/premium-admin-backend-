const express = require("express");
const router = express.Router();

const protect = require("../middleware/protect");
const bankGroupManagerController = require("../controllers/bankGroupManagerController");

// Protect all bank group manager routes
router.use(protect);

// GET /api/bank-group-manager/list
router.get("/list", (req, res, next) =>
  bankGroupManagerController.index(req, res, next)
);

// GET /api/bank-group-manager/edit/:id
router.get("/edit/:id", (req, res, next) =>
  bankGroupManagerController.edit(req, res, next)
);

// POST /api/bank-group-manager/save
router.post("/save", (req, res, next) =>
  bankGroupManagerController.save(req, res, next)
);

// POST /api/bank-group-manager/update
router.post("/update", (req, res, next) =>
  bankGroupManagerController.update(req, res, next)
);

// POST /api/bank-group-manager/active
router.post("/active", (req, res, next) =>
  bankGroupManagerController.active(req, res, next)
);

// GET /api/bank-group-manager/groups/:rangeId
router.get("/groups/:rangeId", (req, res, next) =>
  bankGroupManagerController.manageGroups(req, res, next)
);

router.get("/groups", (req, res, next) =>
  bankGroupManagerController.manageGroups(req, res, next)
);

// POST /api/bank-group-manager/save-group
router.post("/save-group", (req, res, next) =>
  bankGroupManagerController.saveGroup(req, res, next)
);

router.post("/save-group/:range_id", (req, res, next) =>
  bankGroupManagerController.saveGroup(req, res, next)
);

// POST /api/bank-group-manager/active-group
router.post("/active-group", (req, res, next) =>
  bankGroupManagerController.activeGroup(req, res, next)
);

// GET /api/bank-group-manager/edit-group/:group_id
router.get("/edit-group/:group_id", (req, res, next) =>
  bankGroupManagerController.editGroup(req, res, next)
);

// POST /api/bank-group-manager/update-group
router.post("/update-group", (req, res, next) =>
  bankGroupManagerController.updateGroup(req, res, next)
);

// POST /api/bank-group-manager/check-priority
router.post("/check-priority", (req, res, next) =>
  bankGroupManagerController.checkPriority(req, res, next)
);

// GET /api/bank-group-manager/assign-accounts/:range_id/:group_id
router.get("/assign-accounts/:range_id/:group_id", (req, res, next) =>
  bankGroupManagerController.assignAccounts(req, res, next)
);

router.get("/assign-accounts", (req, res, next) =>
  bankGroupManagerController.assignAccounts(req, res, next)
);

// POST /api/bank-group-manager/save-assigned-accounts
router.post("/save-assigned-accounts", (req, res, next) =>
  bankGroupManagerController.saveAssignedAccounts(req, res, next)
);

router.post("/save-assigned-accounts/:range_id/:group_id", (req, res, next) =>
  bankGroupManagerController.saveAssignedAccounts(req, res, next)
);

module.exports = router;
