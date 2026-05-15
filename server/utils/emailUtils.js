import EmailLog from "../models/EmailLog.js";
import dns from "dns";
import { promisify } from "util";

const dnsLookup = promisify(dns.lookup);

// No singleton cache — always create a fresh connection to avoid stale transport
// after Render sleeps/wakes or Gmail drops idle connections
const getTransport = async () => {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;
  const emailHost = process.env.EMAIL_HOST;

  if (!emailUser || !emailPass || !emailHost) return null;

  try {
    const { default: nodemailer } = await import("nodemailer");

    // Resolve hostname to IPv4 explicitly — Render free tier has no IPv6 outbound
    const { address: resolvedHost } = await dnsLookup(emailHost, { family: 4 });
    console.log(`[Email] Resolved ${emailHost} → ${resolvedHost}`);

    const transport = nodemailer.createTransport({
      host: resolvedHost,
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_PORT === "465",
      auth: { user: emailUser, pass: emailPass },
      tls: { rejectUnauthorized: false, servername: emailHost },
      pool: false,
    });
    await transport.verify();
    console.log("[Email] SMTP connection verified OK");
    return transport;
  } catch (err) {
    console.error("[Email] SMTP setup failed:", err.message);
    return null;
  }
};

export const getTransportDirect = getTransport;

export const sendEmail = async ({ to, subject, html, category = "notification", relatedUserId = null, relatedEventId = null }) => {
  console.log(`[Email] Attempting: ${to} — ${subject}`);

  const transport = await getTransport();

  // Save preview log without blocking the send
  createEmailPreview({ to, subject, html, category, relatedUserId, relatedEventId })
    .catch((err) => console.error("[Email] Preview save failed:", err.message));

  if (transport) {
    try {
      await transport.sendMail({
        from: process.env.EMAIL_FROM || `"EventSphere" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html,
      });
      console.log(`[Email] Sent OK to ${to}`);
    } catch (err) {
      console.error(`[Email] Failed to send to ${to}:`, err.message);
    }
  } else {
    console.log(`[Email Preview — no transport] To: ${to}`);
  }
};

export const createEmailPreview = async ({ to, subject, html, category, relatedUserId = null, relatedEventId = null }) => {
  return EmailLog.create({ to, subject, html, category, relatedUserId, relatedEventId });
};

export const sendBookingConfirmationEmail = async ({
  to, userName, eventName, bookingReference, quantity, amountPaid, eventDate, location, relatedUserId, relatedEventId,
}) => {
  const dateStr = eventDate ? new Date(eventDate).toLocaleString() : "TBD";
  const subject = `Booking submitted for ${eventName} — Pending Approval`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #0f766e;">Booking Submitted Successfully</h1>
      <p>Hello ${userName},</p>
      <p>Your booking for <strong>${eventName}</strong> has been submitted and is awaiting admin approval.</p>
      <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Event</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${eventName}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Reference</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${bookingReference}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Quantity</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${quantity} ticket(s)</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Amount Paid</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">$${amountPaid}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Date</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${dateStr}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e5e7eb;"><strong>Location</strong></td><td style="padding: 8px; border: 1px solid #e5e7eb;">${location || "TBD"}</td></tr>
      </table>
      <p>You will receive a confirmation email once an admin approves your ticket. Your QR code will be available in your ticket wallet after approval.</p>
      <p style="color: #6b7280; font-size: 14px;">EventSphere — Event Management Platform</p>
    </div>
  `;
  return sendEmail({ to, subject, html, category: "booking_confirmation", relatedUserId, relatedEventId });
};
