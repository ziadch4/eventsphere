import express from "express";
import {
  createTicketType,
  deleteTicketType,
  getTicketTypesByEvent,
  updateTicketType,
} from "../controllers/ticketTypeController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/events/:eventId/ticket-types", protect, authorize("organization", "admin"), createTicketType);
router.get("/events/:eventId/ticket-types", getTicketTypesByEvent);
router.put("/ticket-types/:id", protect, authorize("organization", "admin"), updateTicketType);
router.delete("/ticket-types/:id", protect, authorize("organization", "admin"), deleteTicketType);

export default router;
