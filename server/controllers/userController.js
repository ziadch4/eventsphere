import bcrypt from "bcryptjs";
import asyncHandler from "../middleware/asyncHandler.js";
import User from "../models/User.js";
import Ticket from "../models/Ticket.js";
import Event from "../models/Event.js";
import OrganizerProfile from "../models/OrganizerProfile.js";
import Favorite from "../models/Favorite.js";
import Notification from "../models/Notification.js";
import UserNotification from "../models/UserNotification.js";
import { attachTicketSummary } from "./eventController.js";

export const getUserProfile = asyncHandler(async (req, res) => {
  const [profile, organizerProfile] = await Promise.all([
    User.findById(req.user._id).select("-passwordHash"),
    OrganizerProfile.findOne({ userId: req.user._id }),
  ]);

  const tickets = await Ticket.find({ userId: req.user._id }).populate("eventId ticketTypeId");
  const now = new Date();

  res.json({
    profile,
    organizerProfile,
    bookingHistory: tickets,
    upcomingEvents: tickets.filter((ticket) => ticket.eventId?.eventDate > now),
    pastEvents: tickets.filter((ticket) => ticket.eventId?.eventDate <= now),
  });
});

export const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  user.firstName = req.body.firstName || user.firstName;
  user.lastName = req.body.lastName || user.lastName;
  user.email = req.body.email || user.email;
  user.phoneNumber = req.body.phoneNumber || user.phoneNumber;

  await user.save();

  res.json({
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
  });
});

export const updateUserPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id);

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    res.status(400);
    throw new Error("Current password is incorrect");
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json({ message: "Password updated successfully" });
});

export const getOrganizerSettings = asyncHandler(async (req, res) => {
  const organizerProfile = await OrganizerProfile.findOne({ userId: req.user._id });
  const events = await Event.find({ organizerId: req.user._id });
  res.json({ organizerProfile, events });
});

export const getAttendeeDashboard = asyncHandler(async (req, res) => {
  const now = new Date();

  const [tickets, favorites, notifications, recommendedEvents] = await Promise.all([
    Ticket.find({ userId: req.user._id }).populate("eventId ticketTypeId").sort({ createdAt: -1 }),
    Favorite.find({ userId: req.user._id }).populate({
      path: "eventId",
      populate: [
        { path: "categoryId", select: "categoryName" },
        { path: "organizerId", select: "firstName lastName" },
      ],
    }),
    UserNotification.find({ userId: req.user._id })
      .populate({
        path: "notificationId",
        populate: { path: "eventId", select: "eventName eventDate" },
      })
      .sort({ receivedAt: -1 })
      .limit(5),
    Event.find({ status: "upcoming", eventDate: { $gte: now } })
      .populate("categoryId organizerId", "categoryName firstName lastName")
      .sort({ eventDate: 1 })
      .limit(6),
  ]);

  // Attach ticketSummary to favorites (same as the /favorites endpoint)
  const favEventDocs = favorites.map((f) => f.eventId).filter(Boolean);
  const favEventsWithSummary = await attachTicketSummary(favEventDocs);
  const favSummaryMap = new Map(favEventsWithSummary.map((e) => [String(e._id), e]));
  const enrichedFavorites = favorites.map((fav) => ({
    ...fav.toObject(),
    eventId: favSummaryMap.get(String(fav.eventId?._id)) ?? fav.toObject().eventId,
  }));

  // Attach ticketSummary to recommended events
  const enrichedRecommended = await attachTicketSummary(recommendedEvents);

  res.json({
    upcomingBookings: tickets.filter((ticket) => ticket.eventId?.eventDate > now && ticket.bookingStatus === "confirmed"),
    recentTickets: tickets.slice(0, 4),
    favorites: enrichedFavorites,
    notifications,
    recommendedEvents: enrichedRecommended,
  });
});
