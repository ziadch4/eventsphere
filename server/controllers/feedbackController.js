import asyncHandler from "../middleware/asyncHandler.js";
import Feedback from "../models/Feedback.js";
import Event from "../models/Event.js";
import Attendance from "../models/Attendance.js";
import Ticket from "../models/Ticket.js";

export const submitFeedback = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) {
    res.status(404);
    throw new Error("Event not found");
  }

  // Block feedback for cancelled events
  if (event.status === "cancelled") {
    res.status(400);
    throw new Error("Feedback is unavailable because this event was cancelled.");
  }

  // Require confirmed ticket
  const userTicket = await Ticket.findOne({
    eventId: event._id,
    userId: req.user._id,
    bookingStatus: "confirmed",
  });

  if (!userTicket) {
    res.status(400);
    throw new Error("You must have a confirmed ticket to submit feedback.");
  }

  // Require actual attendance via QR check-in
  const attendance = await Attendance.findOne({
    eventId: event._id,
    ticketId: userTicket._id,
    status: "checked_in",
  });

  if (!attendance) {
    res.status(400);
    throw new Error("Feedback is only available after your attendance has been confirmed via QR check-in.");
  }

  if (!req.body.rating || req.body.rating < 1 || req.body.rating > 5) {
    res.status(400);
    throw new Error("Rating must be between 1 and 5");
  }

  const feedback = await Feedback.findOneAndUpdate(
    { userId: req.user._id, eventId: req.params.eventId },
    {
      rating: req.body.rating,
      comment: req.body.comment || "",
      submittedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(201).json(feedback);
});

export const getEventFeedback = asyncHandler(async (req, res) => {
  const feedback = await Feedback.find({ eventId: req.params.eventId })
    .populate("userId", "firstName lastName")
    .sort({ submittedAt: -1 });
  res.json(feedback);
});
