import asyncHandler from "../middleware/asyncHandler.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import Feedback from "../models/Feedback.js";
import Attendance from "../models/Attendance.js";
import { getEventMetrics } from "../utils/reportUtils.js";

const ensureOwnership = async (eventId, userId, userRole) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error("Event not found");
  }
  if (userRole !== "admin" && String(event.organizerId) !== String(userId)) {
    throw new Error("Only the event organizer can access this report");
  }
  return event;
};

export const getEventReports = asyncHandler(async (req, res) => {
  const event = await ensureOwnership(req.params.eventId, req.user._id, req.user.role);
  const metrics = await getEventMetrics(event._id);

  const [feedback, attendance, salesByType] = await Promise.all([
    Feedback.find({ eventId: event._id }).populate("userId", "firstName lastName"),
    Attendance.find({ eventId: event._id }).populate("ticketId scannedBy"),
    Ticket.aggregate([
      { $match: { eventId: event._id, bookingStatus: "confirmed" } },
      {
        $group: {
          _id: "$ticketTypeId",
          sold: { $sum: 1 },
          revenue: { $sum: "$amountPaid" },
        },
      },
    ]),
  ]);

  res.json({
    event,
    metrics,
    feedback,
    attendance,
    salesByType,
  });
});

export const getOrganizerDashboard = asyncHandler(async (req, res) => {
  const events = await Event.find({ organizerId: req.user._id }).sort({ eventDate: 1 });
  const metrics = await Promise.all(events.map((event) => getEventMetrics(event._id)));
  const eventIds = events.map((event) => event._id);
  const recentBookings = await Ticket.find({ eventId: { $in: eventIds } })
    .populate("eventId", "eventName eventDate")
    .populate("userId", "firstName lastName email")
    .populate("ticketTypeId", "typeName")
    .sort({ createdAt: -1 })
    .limit(6);

  const dashboard = events.map((event, index) => ({
    event,
    metrics: metrics[index],
  }));

  res.json({
    totalEvents: events.length,
    dashboard,
    upcomingEvents: events.filter((event) => new Date(event.eventDate) > new Date()).slice(0, 5),
    recentBookings,
    totals: {
      ticketsSold: metrics.reduce((sum, item) => sum + item.totalTicketsSold, 0),
      revenue: metrics.reduce((sum, item) => sum + item.revenue, 0),
      attendance: metrics.reduce((sum, item) => sum + item.attendanceCount, 0),
    },
  });
});
