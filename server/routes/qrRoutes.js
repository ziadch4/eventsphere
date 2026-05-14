import express from "express";
import {
  getTicketQRCode,
  scanQRCode,
  validateQRCode,
  publicVerifyTicket,
} from "../controllers/qrController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/tickets/:ticketId/qrcode", protect, getTicketQRCode);
router.post("/checkin/validate", protect, authorize("organization", "host", "admin"), validateQRCode);
router.post("/checkin/scan", protect, authorize("organization", "host", "admin"), scanQRCode);
router.get("/verify-ticket", publicVerifyTicket);

export default router;
