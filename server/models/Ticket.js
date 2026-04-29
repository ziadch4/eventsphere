import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketType", required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    purchaseDate: { type: Date, default: Date.now },
    amountPaid: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    bookingStatus: {
      type: String,
      enum: ["confirmed", "cancelled", "pending", "rejected", "pendingApproval"],
      default: "pendingApproval",
    },
    attendanceStatus: {
      type: String,
      enum: ["notAttended", "attended", "checkedIn"],
      default: "notAttended",
    },
    bookingReference: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Ticket", ticketSchema);
