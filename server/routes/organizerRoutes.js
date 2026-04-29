import express from "express";
import {
  createOrganizerProfile,
  getOrganizerProfile,
  getOrganizerDashboard,
  sendMessageToAttendees,
} from "../controllers/organizerController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Any authenticated user can submit org registration
router.post("/profile", protect, createOrganizerProfile);
router.get("/profile", protect, getOrganizerProfile);
// Dashboard only for approved organizations
router.get("/dashboard", protect, authorize("organization", "admin"), getOrganizerDashboard);
router.post("/events/:eventId/message", protect, authorize("organization", "admin"), sendMessageToAttendees);

export default router;
