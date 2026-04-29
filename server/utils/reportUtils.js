import Ticket from "../models/Ticket.js";
import Attendance from "../models/Attendance.js";
import Feedback from "../models/Feedback.js";
import UserNotification from "../models/UserNotification.js";
import Notification from "../models/Notification.js";
import TicketType from "../models/TicketType.js";

export const getEventMetrics = async (eventId) => {
  const [tickets, attendanceCount, feedback, notifications, ticketTypes] = await Promise.all([
    Ticket.find({ eventId }),
    Attendance.countDocuments({ eventId, status: "checked_in" }),
    Feedback.find({ eventId }),
    Notification.find({ eventId }).select("_id"),
    TicketType.find({ eventId }),
  ]);

  const confirmedTickets = tickets.filter((ticket) => ticket.bookingStatus === "confirmed");
  const cancelledTickets = tickets.filter((ticket) => ticket.bookingStatus === "cancelled");
  const revenue = confirmedTickets.reduce((sum, ticket) => sum + ticket.amountPaid, 0);
  const averageRating =
    feedback.length > 0
      ? feedback.reduce((sum, item) => sum + item.rating, 0) / feedback.length
      : 0;
  const totalQuota = ticketTypes.reduce((sum, type) => sum + type.quota, 0);
  const totalSold = ticketTypes.reduce((sum, type) => sum + type.soldCount, 0);

  const notificationIds = notifications.map((item) => item._id);
  const deliveredNotifications = notificationIds.length
    ? await UserNotification.countDocuments({ notificationId: { $in: notificationIds } })
    : 0;

  return {
    totalTicketsSold: totalSold,
    revenue,
    attendanceCount,
    attendanceRate: confirmedTickets.length ? attendanceCount / confirmedTickets.length : 0,
    remainingAvailability: Math.max(totalQuota - totalSold, 0),
    averageRating,
    cancelledBookings: cancelledTickets.length,
    notificationsSent: deliveredNotifications,
    confirmedBookings: confirmedTickets.length,
  };
};
