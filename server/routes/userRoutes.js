import express from "express";
import {
  getAttendeeDashboard,
  getOrganizerSettings,
  getUserProfile,
  updateUserPassword,
  updateUserProfile,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/profile", protect, getUserProfile);
router.put("/profile", protect, updateUserProfile);
router.put("/password", protect, updateUserPassword);
router.get("/organizer-settings", protect, getOrganizerSettings);
router.get("/dashboard", protect, getAttendeeDashboard);

export default router;
