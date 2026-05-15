import bcrypt from "bcryptjs";
import crypto from "crypto";
import asyncHandler from "../middleware/asyncHandler.js";
import User from "../models/User.js";
import OrganizerProfile from "../models/OrganizerProfile.js";
import generateToken from "../utils/generateToken.js";
import { sendEmail, getTransportDirect } from "../utils/emailUtils.js";

const LOCK_WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const VALID_ROLES = ["attendee", "organization", "host", "admin"];

export const registerUser = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, phoneNumber } = req.body;
  const normalizedEmail = email?.trim().toLowerCase();
  const normalizedFirstName = firstName?.trim();
  const normalizedLastName = lastName?.trim();
  const normalizedPhoneNumber = phoneNumber?.trim();

  if (!normalizedFirstName || !normalizedLastName || !normalizedEmail || !password || !normalizedPhoneNumber) {
    res.status(400);
    throw new Error("Please provide all required fields");
  }

  if (password.length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters long");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    res.status(400);
    throw new Error("Please provide a valid email address");
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    res.status(400);
    throw new Error("An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    firstName: normalizedFirstName,
    lastName: normalizedLastName,
    email: normalizedEmail,
    passwordHash,
    phoneNumber: normalizedPhoneNumber,
    role: "attendee",
  });

  sendEmail({
    to: user.email,
    subject: "Welcome to EventSphere!",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <div style="background:#0f766e;padding:20px 24px;border-radius:12px 12px 0 0;">
          <h2 style="color:white;margin:0;">Welcome to EventSphere 🎉</h2>
        </div>
        <div style="background:#f9fafb;padding:24px;border-radius:0 0 12px 12px;border:1px solid #e5e7eb;">
          <p>Hi ${user.firstName},</p>
          <p>Your account has been created successfully. You can now browse events, book tickets, and manage your schedule.</p>
          <a href="${process.env.CLIENT_URL || "https://event-sphere1-phi.vercel.app"}" style="display:inline-block;background:#0f766e;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;margin:16px 0;">Explore Events</a>
          <p style="color:#6b7280;font-size:13px;">EventSphere — Event Management Platform</p>
        </div>
      </div>
    `,
    category: "notification",
    relatedUserId: user._id,
  }).catch(() => {});

  res.status(201).json({
    token: generateToken(user._id),
    user: {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      role: user.role,
    },
  });
});

export const loginUser = asyncHandler(async (req, res) => {
  const { email, password, expectedRole } = req.body;
  const normalizedEmail = email?.trim().toLowerCase();

  if (!normalizedEmail || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    res.status(423);
    throw new Error("Account is temporarily locked. Please try again later.");
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);

  if (!isMatch) {
    const attempts = (user.failedLoginAttempts || 0) + 1;
    user.failedLoginAttempts = attempts;

    if (attempts >= MAX_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_WINDOW_MS);
      user.failedLoginAttempts = 0;
    }

    await user.save();
    res.status(401);
    throw new Error("Invalid email or password");
  }

  // If client specifies an expected role, verify it matches the real DB role
  if (expectedRole && VALID_ROLES.includes(expectedRole) && user.role !== expectedRole) {
    res.status(403);
    throw new Error(
      `This account is registered as "${user.role}", not "${expectedRole}". Please select the correct role.`
    );
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  // Attach org profile status if organization role
  let orgProfile = null;
  if (user.role === "organization") {
    orgProfile = await OrganizerProfile.findOne({ userId: user._id }).select(
      "organizationName verificationStatus rejectionReason"
    );
  }

  res.json({
    token: generateToken(user._id),
    user: {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      role: user.role,
      orgProfile: orgProfile || undefined,
    },
  });
});

export const logoutUser = asyncHandler(async (_req, res) => {
  res.json({ message: "Logged out successfully." });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = req.user.toObject();

  if (user.role === "organization") {
    const orgProfile = await OrganizerProfile.findOne({ userId: user._id }).select(
      "organizationName verificationStatus rejectionReason"
    );
    user.orgProfile = orgProfile || null;
  }

  res.json(user);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email?.trim().toLowerCase();
  if (!normalizedEmail) {
    res.status(400);
    throw new Error("Email is required");
  }

  const user = await User.findOne({ email: normalizedEmail });
  const successMsg = "If an account with that email exists, a reset link has been sent.";

  if (!user) return res.json({ message: successMsg });

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

  user.resetToken = hashedToken;
  user.resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
  const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "EventSphere — Password Reset",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#0f766e;padding:20px 24px;border-radius:12px 12px 0 0;">
            <h2 style="color:white;margin:0;">Password Reset</h2>
          </div>
          <div style="background:#f9fafb;padding:24px;border-radius:0 0 12px 12px;border:1px solid #e5e7eb;">
            <p>Hello ${user.firstName},</p>
            <p>You requested a password reset. Click below — this link expires in <strong>1 hour</strong>.</p>
            <a href="${resetUrl}" style="display:inline-block;background:#0f766e;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;margin:16px 0;">Reset My Password</a>
            <p style="color:#6b7280;font-size:13px;">If you didn't request this, ignore this email. Your password won't change.</p>
          </div>
        </div>
      `,
      category: "password_reset",
      relatedUserId: user._id,
    });
  } catch (_err) {
    // email failure is silent — token is still valid
  }

  const transport = await getTransportDirect();
  res.json({
    message: successMsg,
    ...(!transport && { demoResetToken: rawToken, demoNote: "SMTP not configured — use this token on the reset page" }),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    res.status(400);
    throw new Error("Token and new password are required");
  }
  if (password.length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters");
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
  const user = await User.findOne({ resetToken: hashedToken, resetTokenExpiry: { $gt: new Date() } });

  if (!user) {
    res.status(400);
    throw new Error("Invalid or expired reset token. Please request a new one.");
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetToken = null;
  user.resetTokenExpiry = null;
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  res.json({ message: "Password reset successfully. You can now sign in with your new password." });
});
