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
    originalAmount: { type: Number, default: 0, min: 0 },
    discountCode: { type: String, default: null },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    discountAmount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Ticket", ticketSchema);
