import QRCodeLib from "qrcode";
import asyncHandler from "../middleware/asyncHandler.js";
import Ticket from "../models/Ticket.js";
import QRCode from "../models/QRCode.js";
import Attendance from "../models/Attendance.js";
import Event from "../models/Event.js";
import StaffAssignment from "../models/StaffAssignment.js";
import User from "../models/User.js";
import TicketType from "../models/TicketType.js";

const canScanEvent = async (userId, eventId) => {
  const event = await Event.findById(eventId);
  if (!event) return false;
  if (String(event.organizerId) === String(userId)) return true;
  const assignment = await StaffAssignment.findOne({
    eventId,
    userId,
    status: { $in: ["assigned", "active"] },
  });
  return Boolean(assignment);
};

export const getTicketQRCode = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.ticketId);
  if (!ticket) {
    res.status(404);
    throw new Error("Ticket not found");
  }

  const isOwner = String(ticket.userId) === String(req.user._id);
  const isOrgOrAdmin = req.user.role === "organization" || req.user.role === "admin";

  if (!isOwner && !isOrgOrAdmin) {
    res.status(403);
    throw new Error("Not authorized to access this QR code");
  }

  const qrCode = await QRCode.findOne({ ticketId: ticket._id });
  if (!qrCode) {
    res.status(404);
    throw new Error("QR code not found");
  }

  // Only generate QR image if ticket is confirmed
  if (ticket.bookingStatus === "pendingApproval") {
    return res.status(400).json({
      message: "QR code is not active yet. Your ticket is pending admin approval.",
      qrCode: { ...qrCode.toObject(), qrImage: null },
    });
  }

  if (ticket.bookingStatus === "rejected") {
    return res.status(400).json({ message: "This ticket was rejected and cannot be used." });
  }

  if (ticket.bookingStatus === "cancelled") {
    return res.status(400).json({ message: "This ticket has been cancelled." });
  }

  const clientUrl = (process.env.CLIENT_URL && !process.env.CLIENT_URL.includes("localhost"))
    ? process.env.CLIENT_URL
    : "https://event-sphere1-ay8126k5x-ziad-s-projects3.vercel.app";

  const verifyUrl = `${clientUrl}/verify?t=${encodeURIComponent(qrCode.qrData)}`;

  const qrImage = await QRCodeLib.toDataURL(verifyUrl, {
    width: 300,
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
  });

  res.json({ qrCode, qrImage });
});

export const validateQRCode = asyncHandler(async (req, res) => {
  const { qrData, eventId } = req.body;

  const qrCode = await QRCode.findOne({ qrData });
  if (!qrCode) {
    return res.status(404).json({ valid: false, reason: "Invalid or unrecognized QR code" });
  }

  const ticket = await Ticket.findById(qrCode.ticketId).populate("userId", "firstName lastName email");
  if (!ticket) {
    return res.status(404).json({ valid: false, reason: "Ticket not found" });
  }

  if (eventId && String(ticket.eventId) !== String(eventId)) {
    return res.status(400).json({ valid: false, reason: "This ticket belongs to a different event" });
  }

  if (ticket.bookingStatus === "pendingApproval") {
    return res.status(400).json({ valid: false, reason: "Ticket is pending admin approval and cannot be used for check-in" });
  }

  if (ticket.bookingStatus !== "confirmed") {
    return res.status(400).json({ valid: false, reason: `Ticket is not active (status: ${ticket.bookingStatus})` });
  }

  if (qrCode.isUsed) {
    return res.status(400).json({ valid: false, reason: "This QR code has already been used" });
  }

  const attendee = ticket.userId;
  return res.json({
    valid: true,
    ticketId: ticket._id,
    qrCodeId: qrCode._id,
    bookingReference: ticket.bookingReference,
    attendee: attendee
      ? { name: `${attendee.firstName} ${attendee.lastName}`, email: attendee.email }
      : null,
  });
});

export const scanQRCode = asyncHandler(async (req, res) => {
  const { qrData, eventId } = req.body;

  if (!qrData) {
    res.status(400);
    throw new Error("QR code data is required");
  }

  if (!eventId) {
    res.status(400);
    throw new Error("Event ID is required");
  }

  const userRole = req.user.role;
  if (userRole !== "admin") {
    const isAllowed = await canScanEvent(req.user._id, eventId);
    if (!isAllowed) {
      res.status(403);
      throw new Error("You are not authorized to scan tickets for this event");
    }
  }

  const event = await Event.findById(eventId);
  if (!event) {
    res.status(404);
    throw new Error("Event not found");
  }

  if (event.status === "cancelled") {
    res.status(400);
    throw new Error("This event has been cancelled");
  }

  const qrCode = await QRCode.findOne({ qrData });
  if (!qrCode) {
    res.status(404);
    throw new Error("Invalid QR code. No matching ticket found.");
  }

  const ticket = await Ticket.findById(qrCode.ticketId).populate("userId", "firstName lastName email");
  if (!ticket || String(ticket.eventId) !== String(eventId)) {
    res.status(400);
    throw new Error("This QR code does not belong to this event");
  }

  if (ticket.bookingStatus === "pendingApproval") {
    res.status(400);
    throw new Error("This ticket is pending admin approval and cannot be used for check-in");
  }

  if (ticket.bookingStatus !== "confirmed") {
    res.status(400);
    throw new Error(`Entry denied: ticket status is "${ticket.bookingStatus}"`);
  }

  if (qrCode.isUsed) {
    res.status(400);
    throw new Error("This ticket has already been scanned. Entry denied — duplicate scan detected.");
  }

  const existingAttendance = await Attendance.findOne({ ticketId: ticket._id });
  if (existingAttendance) {
    res.status(400);
    throw new Error("Attendance has already been recorded for this ticket");
  }

  qrCode.isUsed = true;
  await qrCode.save();

  ticket.attendanceStatus = "checkedIn";
  await ticket.save();

  const attendance = await Attendance.create({
    ticketId: ticket._id,
    qrCodeId: qrCode._id,
    eventId,
    scannedBy: req.user._id,
    status: "checked_in",
  });

  const attendee = ticket.userId;

  res.json({
    message: "Check-in successful! Entry confirmed.",
    attendance,
    attendee: attendee
      ? { name: `${attendee.firstName} ${attendee.lastName}`, email: attendee.email }
      : null,
    bookingReference: ticket.bookingReference,
  });
});

export const publicVerifyTicket = asyncHandler(async (req, res) => {
  const { t } = req.query;
  if (!t) return res.status(400).json({ valid: false, message: "No token provided." });

  const qrCode = await QRCode.findOne({ qrData: t });
  if (!qrCode) return res.status(404).json({ valid: false, message: "QR code not recognized." });

  const ticket = await Ticket.findById(qrCode.ticketId)
    .populate("eventId", "eventName eventDate location")
    .populate("ticketTypeId", "typeName")
    .populate("userId", "firstName lastName");

  if (!ticket) return res.status(404).json({ valid: false, message: "Ticket not found." });

  const isValid = ticket.bookingStatus === "confirmed" && !qrCode.isUsed;

  res.json({
    valid: isValid,
    isUsed: qrCode.isUsed,
    status: ticket.bookingStatus,
    eventName: ticket.eventId?.eventName || "Unknown Event",
    eventDate: ticket.eventId?.eventDate,
    location: ticket.eventId?.location,
    ticketType: ticket.ticketTypeId?.typeName || "General",
    attendeeName: ticket.userId ? `${ticket.userId.firstName} ${ticket.userId.lastName}` : "Attendee",
    bookingReference: ticket.bookingReference,
  });
});
