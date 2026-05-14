import { v4 as uuidv4 } from "uuid";
import asyncHandler from "../middleware/asyncHandler.js";
import Event from "../models/Event.js";
import TicketType from "../models/TicketType.js";
import Ticket from "../models/Ticket.js";
import QRCode from "../models/QRCode.js";
import User from "../models/User.js";
import OrganizerProfile from "../models/OrganizerProfile.js";
import PromoCode from "../models/PromoCode.js";
import { generateBookingReference, simulatePaymentDecision } from "../utils/bookingUtils.js";
import { sendBookingConfirmationEmail, createEmailPreview } from "../utils/emailUtils.js";

// Resolve and validate a promo code — returns { discountPercent, codeNormalized } or throws
const resolvePromoCode = async (rawCode) => {
  const codeNormalized = rawCode.trim().toLowerCase();
  const promo = await PromoCode.findOne({ code: codeNormalized, isActive: true });
  if (!promo) {
    const err = new Error("Invalid discount code");
    err.statusCode = 400;
    throw err;
  }
  return { discountPercent: promo.discountPercent, codeNormalized };
};

export const validatePromoCode = asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!code || !code.trim()) {
    res.status(400);
    throw new Error("No code provided");
  }
  const { discountPercent, codeNormalized } = await resolvePromoCode(code);
  res.json({ valid: true, discountPercent, code: codeNormalized });
});

export const createBooking = asyncHandler(async (req, res) => {
  const { eventId, ticketTypeId, quantity = 1, forceSuccess, discountCode } = req.body;
  const parsedQuantity = Number(quantity);

  // Block non-attendee roles from buying tickets
  if (req.user.role === "organization") {
    res.status(403);
    throw new Error(
      "Organization accounts cannot purchase tickets. Please use an attendee account to buy tickets."
    );
  }
  if (req.user.role === "host") {
    res.status(403);
    throw new Error(
      "Host accounts are not allowed to book tickets. Please use an attendee account to purchase tickets."
    );
  }

  if (!eventId || !ticketTypeId) {
    res.status(400);
    throw new Error("Event and ticket type are required");
  }

  if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
    res.status(400);
    throw new Error("Quantity must be a whole number greater than zero");
  }

  const [event, ticketType] = await Promise.all([
    Event.findById(eventId),
    TicketType.findById(ticketTypeId),
  ]);

  if (!event || !ticketType) {
    res.status(404);
    throw new Error("Event or ticket type not found");
  }

  if (String(ticketType.eventId) !== String(event._id)) {
    res.status(400);
    throw new Error("Selected ticket type does not belong to this event");
  }

  if (event.status === "cancelled" || event.status === "completed") {
    res.status(400);
    throw new Error("Bookings are closed for this event");
  }

  // Atomic increment — prevents overselling under concurrent requests
  const updatedType = await TicketType.findOneAndUpdate(
    { _id: ticketTypeId, $expr: { $lte: [{ $add: ["$soldCount", parsedQuantity] }, "$quota"] } },
    { $inc: { soldCount: parsedQuantity } },
    { new: true }
  );
  if (!updatedType) {
    res.status(400);
    throw new Error("Not enough tickets available. Someone may have just booked the last spot.");
  }

  // Resolve promo code (if provided) — validated server-side regardless of frontend
  let appliedDiscountPercent = 0;
  let appliedDiscountCode = null;
  if (discountCode && discountCode.trim()) {
    try {
      const promo = await resolvePromoCode(discountCode);
      appliedDiscountPercent = promo.discountPercent;
      appliedDiscountCode = promo.codeNormalized;
    } catch (_promoErr) {
      // Roll back quota before rejecting
      await TicketType.findByIdAndUpdate(ticketTypeId, { $inc: { soldCount: -parsedQuantity } });
      res.status(400);
      throw new Error("Invalid discount code");
    }
  }

  const originalAmount = ticketType.price * parsedQuantity;
  const discountAmount = parseFloat(((originalAmount * appliedDiscountPercent) / 100).toFixed(2));
  const finalAmount = parseFloat((originalAmount - discountAmount).toFixed(2));
  const pricePerTicket = parseFloat((ticketType.price * (1 - appliedDiscountPercent / 100)).toFixed(2));

  const paymentResult = simulatePaymentDecision({ amount: finalAmount, forceSuccess });
  if (!paymentResult.success) {
    // Roll back quota increment on payment failure
    await TicketType.findByIdAndUpdate(ticketTypeId, { $inc: { soldCount: -parsedQuantity } });
    res.status(400);
    throw new Error("Payment failed. Please try again.");
  }

  const bookingReference = generateBookingReference();
  const tickets = [];
  const user = await User.findById(req.user._id).select("email firstName lastName");

  for (let index = 0; index < parsedQuantity; index += 1) {
    const ticket = await Ticket.create({
      userId: req.user._id,
      ticketTypeId,
      eventId,
      originalAmount: ticketType.price,
      discountCode: appliedDiscountCode,
      discountPercent: appliedDiscountPercent,
      discountAmount: parseFloat((ticketType.price * appliedDiscountPercent / 100).toFixed(2)),
      amountPaid: pricePerTicket,
      paymentStatus: "paid",
      bookingStatus: "pendingApproval",
      attendanceStatus: "notAttended",
      bookingReference,
    });

    await QRCode.create({
      ticketId: ticket._id,
      qrData: `EMS:${eventId}:${ticket._id}:${uuidv4()}`,
      isUsed: false,
    });

    tickets.push(ticket);
  }

  // Send real email if configured, else save preview
  try {
    await sendBookingConfirmationEmail({
      to: user.email,
      userName: user.firstName,
      eventName: event.eventName,
      bookingReference,
      quantity: parsedQuantity,
      amountPaid: finalAmount,
      eventDate: event.eventDate,
      location: event.location,
      relatedUserId: user._id,
      relatedEventId: event._id,
    });
  } catch (_emailError) {
    // Email failure should not block the booking
  }

  res.status(201).json({
    message: "Booking submitted. Pending admin approval.",
    bookingReference,
    paymentStatus: "paid",
    bookingStatus: "pendingApproval",
    transactionId: paymentResult.transactionId,
    event,
    quantity: parsedQuantity,
    originalAmount,
    discountCode: appliedDiscountCode,
    discountPercent: appliedDiscountPercent,
    discountAmount,
    amountPaid: finalAmount,
    tickets,
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Ticket.find({ userId: req.user._id })
    .populate("eventId ticketTypeId")
    .sort({ createdAt: -1 });
  res.json(bookings);
});

export const getEventRegistrations = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) {
    res.status(404);
    throw new Error("Event not found");
  }

  // Allow access if user is the event organizer or admin
  if (req.user.role !== "admin" && String(event.organizerId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Only the event organizer can view registrations");
  }

  const registrations = await Ticket.find({ eventId: req.params.eventId })
    .populate("userId", "firstName lastName email phoneNumber")
    .populate("ticketTypeId", "typeName price")
    .sort({ createdAt: -1 });

  res.json(registrations);
});

export const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await Ticket.find({ userId: req.user._id })
    .populate("eventId ticketTypeId")
    .sort({ createdAt: -1 });
  const qrCodes = await QRCode.find({ ticketId: { $in: tickets.map((ticket) => ticket._id) } });

  const qrLookup = new Map(qrCodes.map((qr) => [String(qr.ticketId), qr]));

  res.json(
    tickets.map((ticket) => ({
      ...ticket.toObject(),
      qrCode: qrLookup.get(String(ticket._id)) || null,
    }))
  );
});

export const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id).populate("eventId ticketTypeId userId");
  if (!ticket) {
    res.status(404);
    throw new Error("Ticket not found");
  }
  const qrCode = await QRCode.findOne({ ticketId: ticket._id });
  res.json({ ticket, qrCode });
});

export const cancelTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    res.status(404);
    throw new Error("Ticket not found");
  }
  if (String(ticket.userId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only cancel your own ticket");
  }

  if (ticket.bookingStatus === "cancelled") {
    res.status(400);
    throw new Error("Ticket is already cancelled");
  }

  ticket.bookingStatus = "cancelled";
  ticket.paymentStatus = "refunded";
  await ticket.save();

  await TicketType.findOneAndUpdate(
    { _id: ticket.ticketTypeId, soldCount: { $gt: 0 } },
    { $inc: { soldCount: -1 } }
  );

  res.json({ message: "Ticket cancelled successfully", ticket });
});

export const updateRegistrationStatus = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id).populate("eventId");
  if (!ticket) {
    res.status(404);
    throw new Error("Registration not found");
  }

  if (req.user.role !== "admin" && String(ticket.eventId.organizerId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Only the event organizer can update registrations");
  }

  ticket.bookingStatus = req.body.bookingStatus || ticket.bookingStatus;
  await ticket.save();
  res.json(ticket);
});
