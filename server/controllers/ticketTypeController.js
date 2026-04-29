import asyncHandler from "../middleware/asyncHandler.js";
import Event from "../models/Event.js";
import TicketType from "../models/TicketType.js";

const checkOwnership = async (eventId, userId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error("Event not found");
  }
  if (String(event.organizerId) !== String(userId)) {
    throw new Error("Not allowed to manage ticket types for this event");
  }
  return event;
};

export const createTicketType = asyncHandler(async (req, res) => {
  await checkOwnership(req.params.eventId, req.user._id);
  const ticketType = await TicketType.create({
    eventId: req.params.eventId,
    typeName: req.body.typeName,
    price: req.body.price,
    quota: req.body.quota,
  });
  res.status(201).json(ticketType);
});

export const getTicketTypesByEvent = asyncHandler(async (req, res) => {
  const ticketTypes = await TicketType.find({ eventId: req.params.eventId });
  res.json(ticketTypes);
});

export const updateTicketType = asyncHandler(async (req, res) => {
  const ticketType = await TicketType.findById(req.params.id);
  if (!ticketType) {
    res.status(404);
    throw new Error("Ticket type not found");
  }
  await checkOwnership(ticketType.eventId, req.user._id);
  Object.assign(ticketType, req.body);
  await ticketType.save();
  res.json(ticketType);
});

export const deleteTicketType = asyncHandler(async (req, res) => {
  const ticketType = await TicketType.findById(req.params.id);
  if (!ticketType) {
    res.status(404);
    throw new Error("Ticket type not found");
  }
  await checkOwnership(ticketType.eventId, req.user._id);
  await ticketType.deleteOne();
  res.json({ message: "Ticket type deleted" });
});
