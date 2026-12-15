const express = require("express");
const router = express.Router();
const protect = require("../middleware/protect");
const demoidsController = require("../controllers/demoidsController");
const createUploader = require("../middleware/uploads");

// Initialize uploader for site logos
const upload = createUploader("site_logos");

// Apply authentication protection middleware
router.use(protect);

// GET /api/demoids - Get all active demo sites (dropdown/select list)
router.get("/", demoidsController.getDemoSites);

// GET /api/demoids/listing - Get demo sites listing with details
router.get("/listing", demoidsController.getDemoSiteListing);

// POST /api/demoids - Add a new demo site with logo upload
router.post("/", upload.single("site_logo"), demoidsController.addDemoSite);

// PUT /api/demoids/:id - Update an existing demo site with optional logo upload
router.put("/:id", upload.single("site_logo"), demoidsController.updateDemoSite);

// PATCH /api/demoids/status/:id - Toggle/update status of a demo site
router.patch("/status/:id", demoidsController.toggleDemoidStatus);

// DELETE /api/demoids/:id - Soft delete a demo site
router.delete("/:id", demoidsController.deleteDemoSite);

module.exports = router;
