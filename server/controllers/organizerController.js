import asyncHandler from "../middleware/asyncHandler.js";
import OrganizerProfile from "../models/OrganizerProfile.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import Attendance from "../models/Attendance.js";
import TicketType from "../models/TicketType.js";
import { sendEmail } from "../utils/emailUtils.js";
import { createNotificationForUsers } from "../utils/notificationUtils.js";

export const createOrganizerProfile = asyncHandler(async (req, res) => {
  const { organizationName, contactNumber, contactEmail, description } = req.body;

  if (!organizationName?.trim() || !contactNumber?.trim() || !contactEmail?.trim()) {
    res.status(400);
    throw new Error("Organization name, contact number, and contact email are required");
  }

  let profile = await OrganizerProfile.findOne({ userId: req.user._id });
  if (profile) {
    profile.organizationName = organizationName.trim();
    profile.contactNumber = contactNumber.trim();
    profile.contactEmail = contactEmail.trim();
    if (description !== undefined) profile.description = description.trim();
    await profile.save();
  } else {
    profile = await OrganizerProfile.create({
      userId: req.user._id,
      organizationName: organizationName.trim(),
      contactNumber: contactNumber.trim(),
      contactEmail: contactEmail.trim(),
      description: description?.trim() || "",
      verificationStatus: "pending",
    });
  }

  res.status(201).json({
    message: "Organization registration submitted. Awaiting admin approval.",
    profile,
  });
});

export const getOrganizerProfile = asyncHandler(async (req, res) => {
  const profile = await OrganizerProfile.findOne({ userId: req.user._id }).populate(
    "userId",
    "-passwordHash"
  );

  if (!profile) {
    return res.status(404).json({ message: "Organization profile not found" });
  }

  res.json(profile);
});

export const getOrganizerDashboard = asyncHandler(async (req, res) => {
  // Check if organization is approved
  const orgProfile = await OrganizerProfile.findOne({ userId: req.user._id });
  if (!orgProfile || orgProfile.verificationStatus !== "approved") {
    const status = orgProfile?.verificationStatus || "not_registered";
    return res.status(403).json({
      message:
        status === "pending"
          ? "Your organization request is pending admin approval."
          : status === "rejected"
            ? `Your organization request was rejected. Reason: ${orgProfile?.rejectionReason || "Not specified"}`
            : "You must register your organization first.",
      orgStatus: status,
    });
  }

  const events = await Event.find({ organizerId: req.user._id }).sort({ createdAt: -1 });

  const dashboard = [];
  let totalTicketsSold = 0;
  let totalRevenue = 0;
  let totalAttendance = 0;

  for (const event of events) {
    const [ticketTypes, tickets, attendances] = await Promise.all([
      TicketType.find({ eventId: event._id }),
      Ticket.find({ eventId: event._id, bookingStatus: "confirmed" }),
      Attendance.find({ eventId: event._id }),
    ]);

    const eventTicketsSold = ticketTypes.reduce((sum, tt) => sum + tt.soldCount, 0);
    const eventRevenue = tickets.reduce((sum, t) => sum + t.amountPaid, 0);
    const eventAttendance = attendances.length;
    const totalQuota = ticketTypes.reduce((sum, tt) => sum + tt.quota, 0);

    totalTicketsSold += eventTicketsSold;
    totalRevenue += eventRevenue;
    totalAttendance += eventAttendance;

    dashboard.push({
      event,
      metrics: {
        totalTicketsSold: eventTicketsSold,
        revenue: eventRevenue,
        attendanceCount: eventAttendance,
        attendanceRate: eventTicketsSold > 0 ? eventAttendance / eventTicketsSold : 0,
        remainingAvailability: Math.max(totalQuota - eventTicketsSold, 0),
      },
    });
  }

  const recentBookings = await Ticket.find({ eventId: { $in: events.map((e) => e._id) } })
    .populate("userId", "firstName lastName")
    .populate("eventId", "eventName")
    .populate("ticketTypeId", "typeName")
    .sort({ createdAt: -1 })
    .limit(10);

  const upcomingEvents = events
    .filter((e) => e.status === "upcoming" && e.eventDate > new Date())
    .sort((a, b) => a.eventDate - b.eventDate)
    .slice(0, 5);

  res.json({
    dashboard,
    totalEvents: events.length,
    totals: {
      ticketsSold: totalTicketsSold,
      revenue: totalRevenue,
      attendance: totalAttendance,
    },
    recentBookings,
    upcomingEvents,
    orgProfile,
  });
});

export const sendMessageToAttendees = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { subject, message } = req.body;

  if (!subject?.trim() || !message?.trim()) {
    res.status(400);
    throw new Error("Subject and message are required");
  }

  const event = await Event.findById(eventId);
  if (!event) {
    res.status(404);
    throw new Error("Event not found");
  }
  if (req.user.role !== "admin" && String(event.organizerId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("You can only message attendees of your own events");
  }

  const tickets = await Ticket.find({
    eventId,
    bookingStatus: "confirmed",
  }).populate("userId", "email firstName lastName _id");

  if (tickets.length === 0) {
    return res.json({ message: "No confirmed attendees for this event yet", sent: 0, total: 0 });
  }

  let sent = 0;
  const recipientUserIds = [];

  for (const ticket of tickets) {
    if (!ticket.userId?.email) continue;
    recipientUserIds.push(ticket.userId._id);
    try {
      await sendEmail({
        to: ticket.userId.email,
        subject,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #0f766e; padding: 20px 24px; border-radius: 12px 12px 0 0;">
              <h2 style="color: white; margin: 0; font-size: 18px;">Message from ${event.eventName}</h2>
            </div>
            <div style="background: #f9fafb; padding: 24px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
              <p>Hello ${ticket.userId.firstName},</p>
              <div style="background: white; padding: 16px; border-radius: 8px; border-left: 4px solid #0f766e; margin: 16px 0;">
                ${message.replace(/\n/g, "<br>")}
              </div>
              <p style="color: #6b7280; font-size: 13px;">
                This message was sent to confirmed attendees of <strong>${event.eventName}</strong>.
              </p>
            </div>
          </div>
        `,
        category: "organizer_message",
        relatedEventId: event._id,
        relatedUserId: ticket.userId._id,
      });
      sent++;
    } catch (_err) {
      // Continue with other recipients
    }
  }

  if (recipientUserIds.length > 0) {
    try {
      await createNotificationForUsers({
        eventId: event._id,
        createdBy: req.user._id,
        message: `[${event.eventName}] ${subject}`,
        userIds: recipientUserIds,
      });
    } catch (_err) {
      // Notification failure should not block email response
    }
  }

  res.json({ message: `Email sent to ${sent} of ${tickets.length} attendee(s)`, sent, total: tickets.length });
});
