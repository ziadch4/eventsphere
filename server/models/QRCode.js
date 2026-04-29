import mongoose from "mongoose";

const qrCodeSchema = new mongoose.Schema(
  {
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket", required: true, unique: true },
    qrData: { type: String, required: true, unique: true },
    generatedAt: { type: Date, default: Date.now },
    isUsed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("QRCode", qrCodeSchema);
