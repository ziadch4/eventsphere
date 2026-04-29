import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket", required: true, unique: true },
    qrCodeId: { type: mongoose.Schema.Types.ObjectId, ref: "QRCode", required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    scannedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    checkInTime: { type: Date, default: Date.now },
    status: { type: String, enum: ["checked_in", "denied"], default: "checked_in" },
  },
  { timestamps: true }
);

export default mongoose.model("Attendance", attendanceSchema);
