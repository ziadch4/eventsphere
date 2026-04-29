import asyncHandler from "../middleware/asyncHandler.js";
import Favorite from "../models/Favorite.js";
import Event from "../models/Event.js";
import { attachTicketSummary } from "./eventController.js";

export const getMyFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ userId: req.user._id })
    .populate({
      path: "eventId",
      populate: [
        { path: "categoryId", select: "categoryName" },
        { path: "organizerId", select: "firstName lastName" },
      ],
    })
    .sort({ createdAt: -1 });

  // Collect valid populated event documents (guard against deleted events)
  const eventDocs = favorites.map((f) => f.eventId).filter(Boolean);

  // Attach ticketSummary (same function used by the events list endpoint)
  const eventsWithSummary = await attachTicketSummary(eventDocs);
  const summaryMap = new Map(eventsWithSummary.map((e) => [String(e._id), e]));

  const enriched = favorites.map((fav) => ({
    ...fav.toObject(),
    eventId: summaryMap.get(String(fav.eventId?._id)) ?? fav.toObject().eventId,
  }));

  res.json(enriched);
});

export const toggleFavorite = asyncHandler(async (req, res) => {
  const { eventId } = req.body;
  const event = await Event.findById(eventId);

  if (!event) {
    res.status(404);
    throw new Error("Event not found");
  }

  const existingFavorite = await Favorite.findOne({ userId: req.user._id, eventId });
  if (existingFavorite) {
    await existingFavorite.deleteOne();
    return res.json({ message: "Removed from favorites", isFavorite: false });
  }

  await Favorite.create({ userId: req.user._id, eventId });
  return res.status(201).json({ message: "Saved to favorites", isFavorite: true });
});
