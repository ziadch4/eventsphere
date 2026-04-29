import express from "express";
import { addVendor, deleteVendor, getVendors, updateVendor } from "../controllers/vendorController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/events/:eventId/vendors", protect, authorize("organization", "admin"), addVendor);
router.get("/events/:eventId/vendors", protect, authorize("organization", "admin"), getVendors);
router.put("/vendors/:id", protect, authorize("organization", "admin"), updateVendor);
router.delete("/vendors/:id", protect, authorize("organization", "admin"), deleteVendor);

export default router;
