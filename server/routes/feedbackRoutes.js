import express from "express";
import { getEventFeedback, submitFeedback } from "../controllers/feedbackController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/events/:eventId/feedback", protect, submitFeedback);
router.get("/events/:eventId/feedback", getEventFeedback);

export default router;
