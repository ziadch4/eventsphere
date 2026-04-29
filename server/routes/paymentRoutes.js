import express from "express";
import { simulatePayment } from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/simulate", protect, simulatePayment);

export default router;
