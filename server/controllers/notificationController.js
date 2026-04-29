import asyncHandler from "../middleware/asyncHandler.js";
import Ticket from "../models/Ticket.js";
import UserNotification from "../models/UserNotification.js";
import { createNotificationForUsers } from "../utils/notificationUtils.js";

export const sendEventNotification = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const eventId = req.params.eventId;

  const attendees = await Ticket.find({
    eventId,
    bookingStatus: "confirmed",
  }).distinct("userId");

  const notification = await createNotificationForUsers({
    eventId,
    createdBy: req.user._id,
    message,
    userIds: attendees,
  });

  res.status(201).json(notification);
});

export const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await UserNotification.find({ userId: req.user._id })
    .populate({
      path: "notificationId",
      populate: { path: "eventId", select: "eventName eventDate" },
    })
    .sort({ receivedAt: -1 });

  res.json(notifications);
});

export const getNotificationSummary = asyncHandler(async (req, res) => {
  const unreadCount = await UserNotification.countDocuments({ userId: req.user._id, isRead: false });
  res.json({ unreadCount });
});

export const updateNotificationStatus = asyncHandler(async (req, res) => {
  const notification = await UserNotification.findById(req.params.id);
  if (!notification) {
    res.status(404);
    throw new Error("Notification not found");
  }
  if (String(notification.userId) !== String(req.user._id)) {
    res.status(403);
    throw new Error("Not allowed");
  }
  notification.isRead = typeof req.body?.isRead === "boolean" ? req.body.isRead : true;
  await notification.save();
  res.json(notification);
});
