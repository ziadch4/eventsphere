import express from "express";
import {
  getNotificationSummary,
  getMyNotifications,
  sendEventNotification,
  updateNotificationStatus,
} from "../controllers/notificationController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/events/:eventId/notifications", protect, authorize("organization", "admin"), sendEventNotification);
router.get("/notifications/my", protect, getMyNotifications);
router.get("/notifications/summary", protect, getNotificationSummary);
router.patch("/notifications/:id", protect, updateNotificationStatus);
router.patch("/notifications/:id/read", protect, updateNotificationStatus);

export default router;
