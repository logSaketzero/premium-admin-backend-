const express = require("express");
const eventController = require("../controllers/eventController");
const protect = require("../middleware/protect");
// const upload = require("../middleware/uploads");

const router = express.Router();

// Import common uploader
const createUploader = require("../middleware/uploads");

// Create uploader for events folder
const eventUpload = createUploader("events");


router.use(protect);

router.get("/event-list", eventController.getAllEvents);
router.delete("/delete-event/:id", eventController.deleteEvent);

// ADD EVENT
router.post("/add-event", eventUpload.single("event_image"), eventController.addEvent);

// UPDATE EVENT
router.put("/edit-event/:id", eventUpload.single("event_image"), eventController.updateEvent);

module.exports = router;