import asyncHandler from "../middleware/asyncHandler.js";
import Event from "../models/Event.js";
import ScheduleActivity from "../models/ScheduleActivity.js";

const checkEventOwnership = async (eventId, userId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error("Event not found");
  }
  if (String(event.organizerId) !== String(userId)) {
    throw new Error("Only the event organizer can manage schedule activities");
  }
};

export const addScheduleActivity = asyncHandler(async (req, res) => {
  await checkEventOwnership(req.params.eventId, req.user._id);
  const activity = await ScheduleActivity.create({
    eventId: req.params.eventId,
    title: req.body.title,
    description: req.body.description,
    startTime: req.body.startTime,
    endTime: req.body.endTime,
  });
  res.status(201).json(activity);
});

export const getSchedule = asyncHandler(async (req, res) => {
  const schedule = await ScheduleActivity.find({ eventId: req.params.eventId }).sort({ startTime: 1 });
  res.json(schedule);
});

export const updateScheduleActivity = asyncHandler(async (req, res) => {
  const activity = await ScheduleActivity.findById(req.params.id);
  if (!activity) {
    res.status(404);
    throw new Error("Schedule activity not found");
  }
  await checkEventOwnership(activity.eventId, req.user._id);
  Object.assign(activity, req.body);
  await activity.save();
  res.json(activity);
});

export const deleteScheduleActivity = asyncHandler(async (req, res) => {
  const activity = await ScheduleActivity.findById(req.params.id);
  if (!activity) {
    res.status(404);
    throw new Error("Schedule activity not found");
  }
  await checkEventOwnership(activity.eventId, req.user._id);
  await activity.deleteOne();
  res.json({ message: "Schedule activity removed" });
});
