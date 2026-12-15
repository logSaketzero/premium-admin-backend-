const express = require("express");
const dashboardController = require("../controllers/dashboardController");
const dashboardSummaryController = require("../controllers/dashboardSummaryController");
const { CARD_PERMISSIONS } = require("../services/dashboardSummaryService");
const protect = require("../middleware/protect");
const requirePermission = require("../middleware/requirePermission");
const validate = require("../middleware/validate");
const { summaryQuerySchema } = require("../validators/dashboardValidators");

const router = express.Router();

// 🔹 APPLY MIDDLEWARE TO ALL ROUTES BELOW
router.use(protect);

router.get("/dashboard", dashboardController.getDashboard);

/*
| An admin can be granted individual card/chart permissions without the
| "dashboard_access" master permission -- requiring dashboard_access
| specifically here would 403 an admin who only has, say,
| dashboard_total_deposit_access. The service's own getPermittedCardSet()
| already scopes the response to exactly what the admin is allowed to see,
| so the route only needs to confirm they have at least one dashboard-
| related permission at all.
*/
router.get(
  "/dashboard/summary",
  requirePermission(["dashboard_access", ...Object.values(CARD_PERMISSIONS)]),
  validate({ query: summaryQuerySchema }),
  dashboardSummaryController.getSummary
);

module.exports = router;
