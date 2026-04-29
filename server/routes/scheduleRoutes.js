import express from "express";
import {
  addScheduleActivity,
  deleteScheduleActivity,
  getSchedule,
  updateScheduleActivity,
} from "../controllers/scheduleController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/events/:eventId/schedule", protect, authorize("organization", "admin"), addScheduleActivity);
router.get("/events/:eventId/schedule", getSchedule);
router.put("/schedule/:id", protect, authorize("organization", "admin"), updateScheduleActivity);
router.delete("/schedule/:id", protect, authorize("organization", "admin"), deleteScheduleActivity);

export default router;
