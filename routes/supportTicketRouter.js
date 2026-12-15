const express = require("express");

const router = express.Router();
const upload = require("../helpers/uploads");

const SupportTicketController = require("../controllers/supportTicketController");
const requirePermission = require("../middleware/requirePermission");

router.get("/listing",SupportTicketController.getListing);
router.get("/new-count", SupportTicketController.getNewCount);
// Admin-wise performance, so it needs the Manage Tickets right (the listing itself is open to every signed-in admin)
router.get(
  "/statistics",
  requirePermission(["manage_tickets_access", "header_manage-tickets-icons", "header_manage-tickets-icon"]),
  SupportTicketController.getStatistics
);
// router.get("/details/:token_no", SupportTicketController.getDetails);
router.delete("/delete", SupportTicketController.deleteTickets);
router.post("/delete", SupportTicketController.deleteTickets);
router.patch("/mark-as-new/:token_no", SupportTicketController.markAsNew);
router.patch("/mark-as-read/:token_no", SupportTicketController.markAsRead);

// Reply Ticket
router.post("/reply",upload.single("attachment"),SupportTicketController.replyTicket);

router.get("/messages/:token_no",SupportTicketController.getMessages);

// Close Ticket
router.post("/close", SupportTicketController.closeTicket);

module.exports = router;
