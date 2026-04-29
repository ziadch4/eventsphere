import mongoose from "mongoose";

const staffAssignmentSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, required: true },
    assignedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["assigned", "active", "inactive"],
      default: "assigned",
    },
  },
  { timestamps: true }
);

export default mongoose.model("StaffAssignment", staffAssignmentSchema);
