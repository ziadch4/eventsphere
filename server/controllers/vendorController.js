import asyncHandler from "../middleware/asyncHandler.js";
import Event from "../models/Event.js";
import Vendor from "../models/Vendor.js";

const checkEventOwnership = async (eventId, userId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error("Event not found");
  }
  if (String(event.organizerId) !== String(userId)) {
    throw new Error("Only the event organizer can manage vendors");
  }
};

export const addVendor = asyncHandler(async (req, res) => {
  await checkEventOwnership(req.params.eventId, req.user._id);
  const vendor = await Vendor.create({
    eventId: req.params.eventId,
    vendorName: req.body.vendorName,
    serviceProvided: req.body.serviceProvided,
    contactInfo: req.body.contactInfo,
    status: req.body.status || "pending",
  });
  res.status(201).json(vendor);
});

export const getVendors = asyncHandler(async (req, res) => {
  const vendors = await Vendor.find({ eventId: req.params.eventId });
  res.json(vendors);
});

export const updateVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) {
    res.status(404);
    throw new Error("Vendor not found");
  }
  await checkEventOwnership(vendor.eventId, req.user._id);
  Object.assign(vendor, req.body);
  await vendor.save();
  res.json(vendor);
});

export const deleteVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) {
    res.status(404);
    throw new Error("Vendor not found");
  }
  await checkEventOwnership(vendor.eventId, req.user._id);
  await vendor.deleteOne();
  res.json({ message: "Vendor removed" });
});
