import express from "express";
import {
  cancelEvent,
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  getOrganizerEvents,
  getRecommendedEvents,
  searchEvents,
  updateEvent,
  getEventSummary,
} from "../controllers/eventController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getEvents);
router.get("/search", searchEvents);
router.get("/recommendations/my", protect, getRecommendedEvents);
router.get("/organizer/my-events", protect, authorize("organization", "admin"), getOrganizerEvents);
router.get("/:id", getEventById);
router.get("/:id/summary", protect, authorize("organization", "admin"), getEventSummary);
router.post("/", protect, authorize("organization", "admin"), createEvent);
router.put("/:id", protect, authorize("organization", "admin"), updateEvent);
router.delete("/:id", protect, authorize("organization", "admin"), deleteEvent);
router.patch("/:id/cancel", protect, authorize("organization", "admin"), cancelEvent);

export default router;
