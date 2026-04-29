import Notification from "../models/Notification.js";
import UserNotification from "../models/UserNotification.js";
import User from "../models/User.js";
import Event from "../models/Event.js";
import { createEmailPreview } from "./emailUtils.js";

export const createNotificationForUsers = async ({
  eventId,
  createdBy,
  message,
  userIds,
}) => {
  if (!userIds?.length) {
    return null;
  }

  const notification = await Notification.create({
    eventId,
    message,
    createdBy,
  });

  await UserNotification.insertMany(
    userIds.map((userId) => ({
      userId,
      notificationId: notification._id,
    }))
  );

  const [recipients, event] = await Promise.all([
    User.find({ _id: { $in: userIds } }).select("email"),
    Event.findById(eventId).select("eventName"),
  ]);

  await Promise.all(
    recipients.map((recipient) =>
      createEmailPreview({
        to: recipient.email,
        subject: `Update for ${event?.eventName || "your event"}`,
        category: "notification",
        relatedUserId: recipient._id,
        relatedEventId: eventId,
        html: `
          <h1>Event Update</h1>
          <p>${message}</p>
          <p>Open EventSphere to review the latest event details.</p>
        `,
      })
    )
  );

  return notification;
};
