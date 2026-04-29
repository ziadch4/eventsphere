import mongoose from "mongoose";

const ticketTypeSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    typeName: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quota: { type: Number, required: true, min: 1 },
    soldCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("TicketType", ticketTypeSchema);
