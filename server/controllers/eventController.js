import asyncHandler from "../middleware/asyncHandler.js";
import Event from "../models/Event.js";
import TicketType from "../models/TicketType.js";
import ScheduleActivity from "../models/ScheduleActivity.js";
import StaffAssignment from "../models/StaffAssignment.js";
import Vendor from "../models/Vendor.js";
import Ticket from "../models/Ticket.js";
import Favorite from "../models/Favorite.js";
import OrganizerProfile from "../models/OrganizerProfile.js";
import { createNotificationForUsers } from "../utils/notificationUtils.js";

export const attachTicketSummary = async (events) => {
  const eventIds = events.map((event) => event._id);
  const ticketTypes = await TicketType.find({ eventId: { $in: eventIds } });
  const ticketMap = new Map();

  for (const ticketType of ticketTypes) {
    const key = String(ticketType.eventId);
    const current = ticketMap.get(key) || {
      minPrice: Number.POSITIVE_INFINITY,
      maxPrice: 0,
      totalQuota: 0,
      soldCount: 0,
    };

    current.minPrice = Math.min(current.minPrice, ticketType.price);
    current.maxPrice = Math.max(current.maxPrice, ticketType.price);
    current.totalQuota += ticketType.quota;
    current.soldCount += ticketType.soldCount;
    ticketMap.set(key, current);
  }

  return events.map((event) => {
    const summary = ticketMap.get(String(event._id)) || {
      minPrice: 0,
      maxPrice: 0,
      totalQuota: 0,
      soldCount: 0,
    };

    return {
      ...event.toObject(),
      ticketSummary: {
        minPrice: Number.isFinite(summary.minPrice) ? summary.minPrice : 0,
        maxPrice: summary.maxPrice,
        totalQuota: summary.totalQuota,
        soldCount: summary.soldCount,
        remaining: Math.max(summary.totalQuota - summary.soldCount, 0),
      },
    };
  });
};

const ensureOrganizationOwnsEvent = async (eventId, userId, userRole) => {
  const event = await Event.findById(eventId);
  if (!event) {
    const err = new Error("Event not found");
    err.statusCode = 404;
    throw err;
  }
  if (userRole === "admin") return event;
  if (String(event.organizerId) !== String(userId)) {
    const err = new Error("You can only manage your own events");
    err.statusCode = 403;
    throw err;
  }
  return event;
};

export const getEvents = asyncHandler(async (req, res) => {
  const { keyword, category, location, date, status } = req.query;
  const query = {};

  if (keyword) {
    query.$or = [
      { eventName: { $regex: keyword, $options: "i" } },
      { description: { $regex: keyword, $options: "i" } },
      { location: { $regex: keyword, $options: "i" } },
    ];
  }
  if (category) query.categoryId = category;
  if (location) query.location = { $regex: location, $options: "i" };
  if (status) query.status = status;
  if (date) {
    const start = new Date(date);
    const end = new Date(date);
    end.setDate(end.getDate() + 1);
    query.eventDate = { $gte: start, $lt: end };
  }

  const events = await Event.find(query)
    .populate("categoryId organizerId", "categoryName firstName lastName")
    .sort({ eventDate: 1 });

  res.json(await attachTicketSummary(events));
});

export const searchEvents = getEvents;

export const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id).populate(
    "categoryId organizerId",
    "categoryName firstName lastName email"
  );
  if (!event) {
    res.status(404);
    throw new Error("Event not found");
  }

  const [ticketTypes, schedule, staff, vendors] = await Promise.all([
    TicketType.find({ eventId: event._id }),
    ScheduleActivity.find({ eventId: event._id }).sort({ startTime: 1 }),
    StaffAssignment.find({ eventId: event._id }).populate("userId", "firstName lastName email"),
    Vendor.find({ eventId: event._id }),
  ]);

  const relatedEvents = await Event.find({
    _id: { $ne: event._id },
    $or: [{ categoryId: event.categoryId }, { organizerId: event.organizerId }],
    status: { $ne: "cancelled" },
  })
    .populate("categoryId organizerId", "categoryName firstName lastName")
    .sort({ eventDate: 1 })
    .limit(3);

  // Attach org name from OrganizerProfile if available
  let orgName = null;
  if (event.organizerId) {
    const orgProfile = await OrganizerProfile.findOne({ userId: event.organizerId._id || event.organizerId });
    if (orgProfile) orgName = orgProfile.organizationName;
  }

  res.json({ event, ticketTypes, schedule, staff, vendors, relatedEvents, orgName });
});

export const createEvent = asyncHandler(async (req, res) => {
  // Only approved organizations can create events
  if (req.user.role === "organization") {
    const orgProfile = await OrganizerProfile.findOne({ userId: req.user._id });
    if (!orgProfile || orgProfile.verificationStatus !== "approved") {
      res.status(403);
      throw new Error("Your organization must be approved before creating events.");
    }
  }

  const { eventName, description, location, categoryId, eventDate, budget, capacityLimit, imageUrl, tags, featured } =
    req.body;

  if (!budget || !capacityLimit) {
    res.status(400);
    throw new Error("Budget and capacity limit are required");
  }

  const event = await Event.create({
    organizerId: req.user._id,
    eventName,
    description,
    location,
    categoryId,
    eventDate,
    budget,
    capacityLimit,
    imageUrl: imageUrl || "",
    tags: tags || [],
    featured: featured || false,
  });

  res.status(201).json(event);
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await ensureOrganizationOwnsEvent(req.params.id, req.user._id, req.user.role);

  if (event.status === "completed") {
    res.status(400);
    throw new Error("Completed events cannot be edited");
  }

  const allowedFields = [
    "eventName", "description", "location", "categoryId", "eventDate",
    "budget", "capacityLimit", "imageUrl", "tags", "featured", "status",
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      event[field] = req.body[field];
    }
  }

  await event.save();
  res.json(event);
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await ensureOrganizationOwnsEvent(req.params.id, req.user._id, req.user.role);
  await event.deleteOne();
  res.json({ message: "Event deleted" });
});

export const cancelEvent = asyncHandler(async (req, res) => {
  const event = await ensureOrganizationOwnsEvent(req.params.id, req.user._id, req.user.role);
  event.status = "cancelled";
  await event.save();

  const registeredTickets = await Ticket.find({
    eventId: event._id,
    bookingStatus: { $in: ["confirmed", "pendingApproval"] },
  }).select("userId");

  await Ticket.updateMany(
    { eventId: event._id, bookingStatus: { $in: ["confirmed", "pendingApproval"] } },
    { $set: { bookingStatus: "cancelled", paymentStatus: "refunded" } }
  );

  await createNotificationForUsers({
    eventId: event._id,
    createdBy: req.user._id,
    message: `${event.eventName} has been cancelled. Your ticket has been refunded.`,
    userIds: registeredTickets.map((ticket) => ticket.userId),
  });

  res.json({ message: "Event cancelled successfully", event });
});

export const getOrganizerEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ organizerId: req.user._id }).sort({ createdAt: -1 });
  res.json(events);
});

export const getEventSummary = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    res.status(404);
    throw new Error("Event not found");
  }

  // Only event owner or admin can see analytics
  if (req.user.role !== "admin" && String(event.organizerId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only view analytics for your own events");
  }

  const [ticketTypes, tickets, attendances, feedbacks] = await Promise.all([
    TicketType.find({ eventId: event._id }),
    Ticket.find({ eventId: event._id }).populate("userId", "firstName lastName email"),
    import("../models/Attendance.js").then(({ default: Attendance }) =>
      Attendance.find({ eventId: event._id })
    ),
    import("../models/Feedback.js").then(({ default: Feedback }) =>
      Feedback.find({ eventId: event._id })
    ),
  ]);

  const totalQuota = ticketTypes.reduce((sum, tt) => sum + tt.quota, 0);
  const soldCount = ticketTypes.reduce((sum, tt) => sum + tt.soldCount, 0);
  const revenue = tickets
    .filter((t) => t.bookingStatus === "confirmed")
    .reduce((sum, t) => sum + t.amountPaid, 0);
  const avgRating =
    feedbacks.length > 0
      ? feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length
      : null;

  res.json({
    event,
    summary: {
      totalQuota,
      soldCount,
      remaining: Math.max(totalQuota - soldCount, 0),
      revenue,
      attendanceCount: attendances.length,
      feedbackCount: feedbacks.length,
      avgRating: avgRating ? Math.round(avgRating * 10) / 10 : null,
      cancellationStatus: event.status === "cancelled",
    },
    attendees: tickets
      .filter((t) => t.bookingStatus === "confirmed")
      .map((t) => ({
        name: `${t.userId?.firstName} ${t.userId?.lastName}`,
        email: t.userId?.email,
        bookingReference: t.bookingReference,
      })),
  });
});

export const getRecommendedEvents = asyncHandler(async (req, res) => {
  const [favoriteDocs, bookedTickets] = await Promise.all([
    Favorite.find({ userId: req.user._id }).populate({
      path: "eventId",
      select: "categoryId",
    }),
    Ticket.find({ userId: req.user._id, bookingStatus: { $in: ["confirmed", "pendingApproval"] } }).populate({
      path: "eventId",
      select: "categoryId",
    }),
  ]);

  const categoryIds = new Set();
  const excludedEventIds = new Set();

  for (const favorite of favoriteDocs) {
    if (favorite.eventId?.categoryId) {
      categoryIds.add(String(favorite.eventId.categoryId));
    }
    if (favorite.eventId?._id) {
      excludedEventIds.add(String(favorite.eventId._id));
    }
  }

  for (const ticket of bookedTickets) {
    if (ticket.eventId?.categoryId) {
      categoryIds.add(String(ticket.eventId.categoryId));
    }
    if (ticket.eventId?._id) {
      excludedEventIds.add(String(ticket.eventId._id));
    }
  }

  const recommendationQuery = {
    status: "upcoming",
    eventDate: { $gte: new Date() },
    _id: { $nin: [...excludedEventIds] },
  };

  if (categoryIds.size) {
    recommendationQuery.categoryId = { $in: [...categoryIds] };
  }

  let events = await Event.find(recommendationQuery)
    .populate("categoryId organizerId", "categoryName firstName lastName")
    .sort({ featured: -1, eventDate: 1 })
    .limit(8);

  if (!events.length) {
    events = await Event.find({
      status: "upcoming",
      eventDate: { $gte: new Date() },
      _id: { $nin: [...excludedEventIds] },
    })
      .populate("categoryId organizerId", "categoryName firstName lastName")
      .sort({ featured: -1, eventDate: 1 })
      .limit(8);
  }

  res.json(await attachTicketSummary(events));
});
