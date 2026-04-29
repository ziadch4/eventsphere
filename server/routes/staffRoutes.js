import express from "express";
import {
  addStaff,
  deleteStaffAssignment,
  getMyAssignments,
  getStaffByEvent,
  updateStaffAssignment,
} from "../controllers/staffController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/my-assignments", protect, authorize("host", "admin"), getMyAssignments);
router.post("/events/:eventId/staff", protect, authorize("organization", "admin"), addStaff);
router.get("/events/:eventId/staff", protect, authorize("organization", "host", "admin"), getStaffByEvent);
router.put("/staff/:assignmentId", protect, authorize("organization", "admin"), updateStaffAssignment);
router.delete("/staff/:assignmentId", protect, authorize("organization", "admin"), deleteStaffAssignment);

export default router;
