import express from "express";
import {
  getAdminOverview,
  updateOrganizerVerification,
  getPendingTickets,
  approveTicket,
  rejectTicket,
  sendEventReminders,
} from "../controllers/adminController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/overview", getAdminOverview);
router.patch("/organizers/:id", updateOrganizerVerification);
router.get("/tickets/pending", getPendingTickets);
router.patch("/tickets/:id/approve", approveTicket);
router.patch("/tickets/:id/reject", rejectTicket);
router.post("/reminders/send", sendEventReminders);

export default router;
