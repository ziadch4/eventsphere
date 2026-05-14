import express from "express";
import {
  createBooking,
  getEventRegistrations,
  getMyBookings,
  updateRegistrationStatus,
  validatePromoCode,
} from "../controllers/bookingController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/validate-promo", protect, validatePromoCode);
router.post("/", protect, createBooking);
router.get("/my", protect, getMyBookings);
router.get("/event/:eventId", protect, authorize("organization", "admin"), getEventRegistrations);
router.patch("/registration/:id", protect, authorize("organization", "admin"), updateRegistrationStatus);

export default router;
