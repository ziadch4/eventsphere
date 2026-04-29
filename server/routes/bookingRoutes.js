import express from "express";
import {
  createBooking,
  getEventRegistrations,
  getMyBookings,
  updateRegistrationStatus,
} from "../controllers/bookingController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createBooking);
router.get("/my", protect, getMyBookings);
router.get("/event/:eventId", protect, authorize("organization", "admin"), getEventRegistrations);
router.patch("/registration/:id", protect, authorize("organization", "admin"), updateRegistrationStatus);

export default router;
