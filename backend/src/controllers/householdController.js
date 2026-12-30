const Household = require("../models/Household");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const generateInviteCode = require("../utils/inviteCode");
const { requireHouseholdMember, isAdmin } = require("../middleware/householdAccess");

exports.createHousehold = asyncHandler(async (req, res) => {
  const { name, address = "" } = req.body;
  if (!name) throw httpError(400, "Household name is required");

  let inviteCode;
  do { inviteCode = generateInviteCode(); }
  while (await Household.exists({ inviteCode }));

  const household = await Household.create({
    name, address, createdBy: req.user._id, inviteCode,
    members: [{ user: req.user._id, role: "admin" }]
  });
  res.status(201).json({ success: true, household });
});

exports.getMyHouseholds = asyncHandler(async (req, res) => {
  const households = await Household.find({ "members.user": req.user._id })
    .populate("members.user", "name email");
  res.json({ success: true, count: households.length, households });
});

exports.getHousehold = asyncHandler(async (req, res) => {
  const household = await requireHouseholdMember(req.params.id, req.user._id);
  await household.populate("members.user", "name email profileImage");
  res.json({ success: true, household });
});

exports.joinHousehold = asyncHandler(async (req, res) => {
  const code = String(req.body.inviteCode || "").trim().toUpperCase();
  if (!code) throw httpError(400, "Invite code is required");
  const household = await Household.findOne({ inviteCode: code });
  if (!household) throw httpError(404, "Invalid invite code");

  if (household.members.some((m) => String(m.user) === String(req.user._id))) {
    throw httpError(409, "You are already a member of this household");
  }
  household.members.push({ user: req.user._id, role: "member" });
  await household.save();
  res.json({ success: true, message: "Joined household successfully", household });
});

exports.removeMember = asyncHandler(async (req, res) => {
  const household = await requireHouseholdMember(req.params.id, req.user._id);
  if (!isAdmin(household, req.user._id)) throw httpError(403, "Only household admins can remove members");
  if (String(req.params.userId) === String(household.createdBy)) {
    throw httpError(400, "The household creator cannot be removed");
  }
  household.members = household.members.filter((m) => String(m.user) !== req.params.userId);
  await household.save();
  res.json({ success: true, message: "Member removed" });
});

exports.getMembers = asyncHandler(async (req, res) => {
  const household = await requireHouseholdMember(req.params.id, req.user._id);
  await household.populate("members.user", "name email profileImage");
  res.json({ success: true, members: household.members });
});
