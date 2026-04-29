import express from "express";
import { cancelTicket, getMyTickets, getTicketById } from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/my", protect, getMyTickets);
router.get("/:id", protect, getTicketById);
router.patch("/:id/cancel", protect, cancelTicket);

export default router;
