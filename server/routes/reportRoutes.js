import express from "express";
import { getEventReports, getOrganizerDashboard } from "../controllers/reportController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/events/:eventId/reports", protect, authorize("organization", "admin"), getEventReports);
router.get("/organizer/dashboard", protect, authorize("organization", "admin"), getOrganizerDashboard);

export default router;
