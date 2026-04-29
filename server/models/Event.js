import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "EventCategory", required: true },
    eventName: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    eventDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed", "cancelled"],
      default: "upcoming",
    },
    budget: { type: Number, required: true, min: 0 },
    capacityLimit: { type: Number, required: true, min: 1 },
    imageUrl: { type: String, default: "" },
    tags: [{ type: String, trim: true }],
    featured: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export default mongoose.model("Event", eventSchema);
