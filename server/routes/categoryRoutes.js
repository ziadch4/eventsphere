import express from "express";
import { createCategory, getCategories } from "../controllers/categoryController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getCategories);
router.post("/", protect, authorize("organization", "admin"), createCategory);

export default router;
