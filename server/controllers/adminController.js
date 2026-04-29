import asyncHandler from "../middleware/asyncHandler.js";
import OrganizerProfile from "../models/OrganizerProfile.js";
import User from "../models/User.js";
import EmailLog from "../models/EmailLog.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import TicketType from "../models/TicketType.js";
import QRCode from "../models/QRCode.js";
import { sendEmail, createEmailPreview } from "../utils/emailUtils.js";

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const [users, organizerProfiles, events, emailLogs, pendingTickets] = await Promise.all([
    User.countDocuments(),
    OrganizerProfile.find().populate("userId", "firstName lastName email role"),
    Event.countDocuments(),
    EmailLog.find().sort({ createdAt: -1 }).limit(20),
    Ticket.find({ bookingStatus: "pendingApproval" })
      .populate("userId", "firstName lastName email")
      .populate("eventId", "eventName eventDate location")
      .populate("ticketTypeId", "typeName price")
      .sort({ createdAt: -1 }),
  ]);

  res.json({
    totals: {
      users,
      events,
      organizerProfiles: organizerProfiles.length,
      pendingOrganizerProfiles: organizerProfiles.filter((profile) => profile.verificationStatus === "pending").length,
      pendingTickets: pendingTickets.length,
    },
    organizerProfiles,
    emailLogs,
    pendingTickets,
  });
});

export const updateOrganizerVerification = asyncHandler(async (req, res) => {
  const profile = await OrganizerProfile.findById(req.params.id);
  if (!profile) {
    res.status(404);
    throw new Error("Organization profile not found");
  }

  const { verificationStatus, rejectionReason } = req.body;
  if (!["pending", "approved", "rejected"].includes(verificationStatus)) {
    res.status(400);
    throw new Error("Invalid verification status");
  }

  profile.verificationStatus = verificationStatus;
  profile.reviewedAt = new Date();
  profile.reviewedBy = req.user._id;
  if (verificationStatus === "rejected" && rejectionReason) {
    profile.rejectionReason = rejectionReason;
  }
  await profile.save();

  const owner = await User.findById(profile.userId).select("email firstName role");

  if (owner) {
    // Update user role based on approval
    if (verificationStatus === "approved" && owner.role !== "organization") {
      await User.findByIdAndUpdate(owner._id, { role: "organization" });
    }

    const statusLabel = verificationStatus === "approved" ? "approved" : verificationStatus;
    const emailSubject =
      verificationStatus === "approved"
        ? "Your organization registration has been approved"
        : verificationStatus === "rejected"
          ? "Your organization registration request was not approved"
          : `Organization profile status updated: ${statusLabel}`;

    const emailHtml =
      verificationStatus === "approved"
        ? `<h1>Welcome to EventSphere!</h1>
           <p>Hello ${owner.firstName},</p>
           <p>Your organization <strong>${profile.organizationName}</strong> has been approved.</p>
           <p>You can now log in and start creating events on EventSphere.</p>`
        : verificationStatus === "rejected"
          ? `<h1>Organization Registration Update</h1>
             <p>Hello ${owner.firstName},</p>
             <p>We were unable to approve your organization <strong>${profile.organizationName}</strong> at this time.</p>
             ${rejectionReason ? `<p>Reason: ${rejectionReason}</p>` : ""}
             <p>Please contact support if you have questions.</p>`
          : `<h1>Organization Status Update</h1>
             <p>Hello ${owner.firstName},</p>
             <p>Your organization status is now: ${statusLabel}</p>`;

    try {
      await sendEmail({
        to: owner.email,
        subject: emailSubject,
        html: emailHtml,
        category: "organizer_profile",
        relatedUserId: owner._id,
      });
    } catch (_err) {
      // Email failure should not block the update
    }
  }

  res.json(profile);
});

export const getPendingTickets = asyncHandler(async (_req, res) => {
  const tickets = await Ticket.find({ bookingStatus: "pendingApproval" })
    .populate("userId", "firstName lastName email phoneNumber")
    .populate("eventId", "eventName eventDate location")
    .populate("ticketTypeId", "typeName price")
    .sort({ createdAt: -1 });

  res.json(tickets);
});

export const approveTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)
    .populate("userId", "email firstName lastName")
    .populate("eventId", "eventName eventDate location")
    .populate("ticketTypeId", "typeName");

  if (!ticket) {
    res.status(404);
    throw new Error("Ticket not found");
  }

  if (ticket.bookingStatus !== "pendingApproval") {
    res.status(400);
    throw new Error("This ticket is not pending approval");
  }

  ticket.bookingStatus = "confirmed";
  await ticket.save();

  // Activate QR code
  const qrRecord = await QRCode.findOne({ ticketId: ticket._id });
  await QRCode.findOneAndUpdate({ ticketId: ticket._id }, { isUsed: false });

  // Send confirmation email with PDF ticket
  try {
    const { generateTicketPdfBuffer } = await import("../utils/pdfUtils.js");
    const pdfBuffer = await generateTicketPdfBuffer({
      eventName: ticket.eventId?.eventName || "Event",
      eventDate: ticket.eventId?.eventDate,
      location: ticket.eventId?.location,
      ticketTypeName: ticket.ticketTypeId?.typeName,
      bookingReference: ticket.bookingReference,
      attendeeName: `${ticket.userId.firstName} ${ticket.userId.lastName || ""}`.trim(),
      attendeeEmail: ticket.userId.email,
      qrData: qrRecord?.qrData || ticket.bookingReference,
    });

    const { getTransportDirect } = await import("../utils/emailUtils.js");
    const transport = await getTransportDirect();

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #0f766e; padding: 24px; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 22px;">🎉 Ticket Confirmed!</h1>
        </div>
        <div style="background: #f9fafb; padding: 24px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
          <p>Hello <strong>${ticket.userId.firstName}</strong>,</p>
          <p>Your ticket for <strong>${ticket.eventId?.eventName}</strong> has been confirmed!</p>
          <table style="border-collapse: collapse; width: 100%; margin: 16px 0; background: white; border-radius: 8px; overflow: hidden;">
            <tr><td style="padding: 10px 14px; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 13px;">Event</td><td style="padding: 10px 14px; border-bottom: 1px solid #f3f4f6; font-weight: 700;">${ticket.eventId?.eventName}</td></tr>
            <tr><td style="padding: 10px 14px; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 13px;">Reference</td><td style="padding: 10px 14px; border-bottom: 1px solid #f3f4f6; font-family: monospace; font-weight: 700; color: #0f766e;">${ticket.bookingReference}</td></tr>
            <tr><td style="padding: 10px 14px; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 13px;">Ticket Type</td><td style="padding: 10px 14px; border-bottom: 1px solid #f3f4f6;">${ticket.ticketTypeId?.typeName}</td></tr>
            <tr><td style="padding: 10px 14px; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 13px;">Date</td><td style="padding: 10px 14px; border-bottom: 1px solid #f3f4f6;">${ticket.eventId?.eventDate ? new Date(ticket.eventId.eventDate).toLocaleString() : "TBD"}</td></tr>
            <tr><td style="padding: 10px 14px; color: #6b7280; font-size: 13px;">Location</td><td style="padding: 10px 14px;">${ticket.eventId?.location || "TBD"}</td></tr>
          </table>
          <p style="background: #ecfdf5; border: 1px solid #a7f3d0; padding: 12px; border-radius: 8px; color: #065f46; font-size: 14px;">
            📎 Your PDF ticket with QR code is attached. Please present it at the event entrance.
          </p>
          <p style="color: #6b7280; font-size: 13px; margin-top: 16px;">EventSphere — Event Management Platform</p>
        </div>
      </div>
    `;

    const emailOptions = {
      from: process.env.EMAIL_FROM || `"EventSphere" <${process.env.EMAIL_USER}>`,
      to: ticket.userId.email,
      subject: `Ticket confirmed for ${ticket.eventId?.eventName}`,
      html,
      attachments: [
        {
          filename: `ticket-${ticket.bookingReference}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    };

    if (transport) {
      await transport.sendMail(emailOptions);
    }

    // Also log to EmailLog
    await import("../models/EmailLog.js").then(({ default: EmailLog }) =>
      EmailLog.create({
        to: ticket.userId.email,
        subject: emailOptions.subject,
        html,
        category: "booking_confirmation",
        relatedUserId: ticket.userId._id,
        relatedEventId: ticket.eventId?._id,
      })
    );
  } catch (emailErr) {
    console.error("[PDF Email] Failed:", emailErr.message);
    // Email/PDF failure should not block ticket approval
  }

  res.json({ message: "Ticket approved successfully", ticket });
});

export const rejectTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id)
    .populate("userId", "email firstName")
    .populate("eventId", "eventName");

  if (!ticket) {
    res.status(404);
    throw new Error("Ticket not found");
  }

  if (ticket.bookingStatus !== "pendingApproval") {
    res.status(400);
    throw new Error("This ticket is not pending approval");
  }

  ticket.bookingStatus = "rejected";
  ticket.paymentStatus = "refunded";
  await ticket.save();

  // Free up quota so the slot becomes available again
  await TicketType.findByIdAndUpdate(ticket.ticketTypeId, { $inc: { soldCount: -1 } });

  try {
    await sendEmail({
      to: ticket.userId.email,
      subject: `Ticket request declined for ${ticket.eventId?.eventName}`,
      html: `
        <h1>Ticket Request Update</h1>
        <p>Hello ${ticket.userId.firstName},</p>
        <p>Your ticket request for <strong>${ticket.eventId?.eventName}</strong> could not be approved.</p>
        <p>Booking Reference: ${ticket.bookingReference}</p>
        <p>Your payment will be refunded. Please contact support if you have questions.</p>
      `,
      category: "booking_confirmation",
      relatedUserId: ticket.userId._id,
      relatedEventId: ticket.eventId?._id,
    });
  } catch (_err) {
    // Email failure should not block ticket rejection
  }

  res.json({ message: "Ticket rejected", ticket });
});

export const sendEventReminders = asyncHandler(async (req, res) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(tomorrow);
  dayAfter.setDate(dayAfter.getDate() + 1);

  const upcomingEvents = await Event.find({
    eventDate: { $gte: tomorrow, $lt: dayAfter },
    status: "upcoming",
  });

  let sent = 0;
  for (const event of upcomingEvents) {
    const tickets = await Ticket.find({
      eventId: event._id,
      bookingStatus: "confirmed",
    }).populate("userId", "email firstName");

    for (const ticket of tickets) {
      if (!ticket.userId?.email) continue;
      try {
        await sendEmail({
          to: ticket.userId.email,
          subject: `Reminder: ${event.eventName} is tomorrow!`,
          html: `
            <h1>Event Reminder</h1>
            <p>Hello ${ticket.userId.firstName},</p>
            <p>This is a reminder that <strong>${event.eventName}</strong> is happening tomorrow.</p>
            <p>Date: ${new Date(event.eventDate).toLocaleString()}</p>
            <p>Location: ${event.location}</p>
            <p>Booking Reference: ${ticket.bookingReference}</p>
            <p>Remember to bring your QR code ticket!</p>
          `,
          category: "notification",
          relatedUserId: ticket.userId._id,
          relatedEventId: event._id,
        });
        sent += 1;
      } catch (_err) {
        // Continue sending to other users
      }
    }
  }

  res.json({ message: `Reminder emails sent: ${sent}`, eventsFound: upcomingEvents.length });
});
