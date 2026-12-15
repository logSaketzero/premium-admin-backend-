const express = require("express");
const protect = require("../middleware/protect");
const createUploader = require("../middleware/uploads");
const notificationController = require("../controllers/notificationController");

const router = express.Router();
const upload = createUploader("notifications");

router.use(protect);

router.get("/list", notificationController.getAllNotifications);
router.get("/details/:id", notificationController.getNotificationById);
router.post("/view/:id", notificationController.markNotificationViewed);

router.post(
  "/create",
  upload.single("notification_image"),
  notificationController.createNotification
);

router.patch(
  "/status/:id",
  notificationController.updateNotificationStatus
);

router.put(
  "/update/:id",
  upload.single("notification_image"),
  notificationController.updateNotification
);

router.delete(
  "/delete/:id",
  notificationController.deleteNotification
);

module.exports = router;
