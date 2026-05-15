import asyncHandler from "../middleware/asyncHandler.js";
import Event from "../models/Event.js";
import StaffAssignment from "../models/StaffAssignment.js";
import User from "../models/User.js";

const checkEventOwnership = async (eventId, userId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error("Event not found");
  }
  if (String(event.organizerId) !== String(userId)) {
    throw new Error("Only the event organizer can manage staff");
  }
  return event;
};

export const addStaff = asyncHandler(async (req, res) => {
  await checkEventOwnership(req.params.eventId, req.user._id);

  const { email, userId, role, status } = req.body;

  const staffUser = email
    ? await User.findOne({ email: email.trim().toLowerCase() })
    : await User.findById(userId);

  if (!staffUser) {
    res.status(404);
    throw new Error("No registered user found with that email address");
  }

  if (staffUser.role === "attendee") {
    staffUser.role = "host";
    await staffUser.save();
  }

  const assignment = await StaffAssignment.create({
    eventId: req.params.eventId,
    userId: staffUser._id,
    role,
    status: status || "assigned",
  });

  res.status(201).json(assignment);
});

export const getStaffByEvent = asyncHandler(async (req, res) => {
  const staff = await StaffAssignment.find({ eventId: req.params.eventId }).populate(
    "userId",
    "firstName lastName email phoneNumber"
  );
  res.json(staff);
});

export const updateStaffAssignment = asyncHandler(async (req, res) => {
  const assignment = await StaffAssignment.findById(req.params.assignmentId);
  if (!assignment) {
    res.status(404);
    throw new Error("Staff assignment not found");
  }
  await checkEventOwnership(assignment.eventId, req.user._id);
  Object.assign(assignment, req.body);
  await assignment.save();
  res.json(assignment);
});

export const deleteStaffAssignment = asyncHandler(async (req, res) => {
  const assignment = await StaffAssignment.findById(req.params.assignmentId);
  if (!assignment) {
    res.status(404);
    throw new Error("Staff assignment not found");
  }
  await checkEventOwnership(assignment.eventId, req.user._id);
  await assignment.deleteOne();
  res.json({ message: "Staff assignment removed" });
});

export const getMyAssignments = asyncHandler(async (req, res) => {
  const assignments = await StaffAssignment.find({
    userId: req.user._id,
    status: { $in: ["assigned", "active"] },
  }).populate("eventId", "eventName eventDate location status organizerId");

  const events = assignments
    .map((a) => a.eventId)
    .filter(Boolean)
    .filter((e) => e.status !== "cancelled");

  res.json(events);
});
