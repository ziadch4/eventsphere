import mongoose from "mongoose";

const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true },
    subject: { type: String, required: true },
    html: { type: String, required: true },
    category: {
      type: String,
      enum: ["booking_confirmation", "organizer_profile", "notification"],
      required: true,
    },
    relatedUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    relatedEventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", default: null },
  },
  { timestamps: true }
);

export default mongoose.model("EmailLog", emailLogSchema);
