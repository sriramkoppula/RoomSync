const Settlement = require("../models/Settlement");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const { requireHouseholdMember } = require("../middleware/householdAccess");
const { calculateBalances, makeSuggestions } = require("../services/settlementService");
const { toPaise, fromPaise } = require("../utils/money");

exports.getSummary = asyncHandler(async (req, res) => {
  const household = await requireHouseholdMember(req.params.householdId, req.user._id);
  await household.populate("members.user", "name email profileImage");
  const balances = await calculateBalances(household._id);
  const data = household.members.map((m) => ({
    user: m.user,
    netBalance: fromPaise(balances.get(String(m.user?._id || m.user)) || 0)
  }));
  res.json({ success: true, balances: data });
});

exports.getSuggestions = asyncHandler(async (req, res) => {
  const household = await requireHouseholdMember(req.params.householdId, req.user._id);
  await household.populate("members.user", "name email profileImage");
  const memberMap = new Map(
    household.members.map((m) => [String(m.user?._id || m.user), m.user])
  );
  const balances = await calculateBalances(household._id);
  const suggestions = makeSuggestions(balances).map((s) => ({
    ...s,
    fromUser: memberMap.get(String(s.fromUser)) || s.fromUser,
    toUser: memberMap.get(String(s.toUser)) || s.toUser
  }));
  res.json({ success: true, suggestions });
});

exports.createSettlement = asyncHandler(async (req, res) => {
  const { householdId, toUser, amount, paymentMethod = "other", note = "" } = req.body;
  const household = await requireHouseholdMember(householdId, req.user._id);
  if (!toUser || amount === undefined) throw httpError(400, "householdId, toUser and amount are required");
  if (String(toUser) === String(req.user._id)) throw httpError(400, "You cannot settle a payment to yourself");

  const memberIds = household.members.map((m) => String(m.user));
  if (!memberIds.includes(String(toUser))) throw httpError(400, "Recipient must belong to this household");

  const amountPaise = toPaise(amount);
  if (amountPaise <= 0) throw httpError(400, "Settlement amount must be greater than zero");

  // This endpoint records a proposed payment. It affects balances only after confirmation.
  const settlement = await Settlement.create({
    household: householdId, fromUser: req.user._id, toUser, amountPaise,
    paymentMethod, note, createdBy: req.user._id, status: "pending"
  });
  res.status(201).json({ success: true, settlement: { ...settlement.toObject(), amount: fromPaise(amountPaise) } });
});

exports.updateSettlementStatus = asyncHandler(async (req, res) => {
  const settlement = await Settlement.findById(req.params.id);
  if (!settlement) throw httpError(404, "Settlement not found");
  const household = await requireHouseholdMember(settlement.household, req.user._id);
  const allowed = ["completed", "rejected"];
  if (!allowed.includes(req.body.status)) throw httpError(400, "Status must be completed or rejected");

  const isRecipient = String(settlement.toUser) === String(req.user._id);
  const isAdmin = household.members.some((m) => String(m.user) === String(req.user._id) && m.role === "admin");
  if (!isRecipient && !isAdmin) throw httpError(403, "Only recipient or household admin can confirm/reject payment");
  if (settlement.status !== "pending") throw httpError(409, "Only pending settlements can be updated");

  settlement.status = req.body.status;
  if (req.body.status === "completed") settlement.confirmedAt = new Date();
  await settlement.save();
  res.json({ success: true, settlement });
});

exports.getHistory = asyncHandler(async (req, res) => {
  await requireHouseholdMember(req.params.householdId, req.user._id);
  const settlements = await Settlement.find({ household: req.params.householdId })
    .sort({ createdAt: -1 })
    .populate("fromUser", "name email")
    .populate("toUser", "name email");
  res.json({ success: true, count: settlements.length, settlements: settlements.map((s) => ({
    ...s.toObject(), amount: fromPaise(s.amountPaise)
  })) });
});
