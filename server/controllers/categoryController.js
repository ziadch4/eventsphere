import asyncHandler from "../middleware/asyncHandler.js";
import EventCategory from "../models/EventCategory.js";

export const getCategories = asyncHandler(async (_req, res) => {
  const categories = await EventCategory.find().sort({ categoryName: 1 });
  res.json(categories);
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await EventCategory.create({ categoryName: req.body.categoryName });
  res.status(201).json(category);
});
