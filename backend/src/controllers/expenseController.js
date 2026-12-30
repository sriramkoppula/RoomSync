const Expense = require("../models/Expense");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const { requireHouseholdMember } = require("../middleware/householdAccess");
const { buildSplits, presentExpense } = require("../services/expenseService");
const { toPaise, fromPaise } = require("../utils/money");

async function validateParticipants(household, paidBy, participants) {
  const allowed = new Set(household.members.map((m) => String(m.user)));
  if (!allowed.has(String(paidBy))) throw httpError(400, "Payer must be a household member");
  for (const p of participants) {
    if (!allowed.has(String(p.user))) throw httpError(400, "Every split participant must belong to this household");
  }
}

exports.createExpense = asyncHandler(async (req, res) => {
  const { householdId, title, amount, category, paidBy, splitType = "equal", participants, description, expenseDate } = req.body;
  const household = await requireHouseholdMember(householdId, req.user._id);
  if (!title || amount === undefined || !paidBy) throw httpError(400, "householdId, title, amount and paidBy are required");
  const splitParticipants = participants || household.members.map((m) => ({ user: m.user }));
  await validateParticipants(household, paidBy, splitParticipants);
  const splits = buildSplits(amount, splitType, splitParticipants);

  const expense = await Expense.create({
    household: household._id, title, amountPaise: toPaise(amount), category, paidBy,
    splitType, splits, description, expenseDate, createdBy: req.user._id
  });
  res.status(201).json({ success: true, expense: presentExpense(expense) });
});

exports.getExpenses = asyncHandler(async (req, res) => {
  await requireHouseholdMember(req.params.householdId, req.user._id);
  const expenses = await Expense.find({ household: req.params.householdId })
    .sort({ expenseDate: -1 }).populate("paidBy", "name email").populate("splits.user", "name email");
  res.json({ success: true, count: expenses.length, expenses: expenses.map(presentExpense) });
});

exports.getExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id)
    .populate("paidBy", "name email").populate("splits.user", "name email");
  if (!expense) throw httpError(404, "Expense not found");
  await requireHouseholdMember(expense.household, req.user._id);
  res.json({ success: true, expense: presentExpense(expense) });
});

exports.updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw httpError(404, "Expense not found");
  const household = await requireHouseholdMember(expense.household, req.user._id);
  if (String(expense.createdBy) !== String(req.user._id) &&
      !household.members.some((m) => String(m.user) === String(req.user._id) && m.role === "admin")) {
    throw httpError(403, "Only the creator or a household admin can edit this expense");
  }

  const { title, amount, category, paidBy, splitType, participants, description, expenseDate } = req.body;
  const nextAmount = amount !== undefined ? amount : fromPaise(expense.amountPaise);
  const nextPaidBy = paidBy || expense.paidBy;
  const nextSplitType = splitType || expense.splitType;
  const nextParticipants = participants || expense.splits.map((s) => ({
    user: s.user, share: fromPaise(s.sharePaise)
  }));

  await validateParticipants(household, nextPaidBy, nextParticipants);
  expense.title = title ?? expense.title;
  expense.amountPaise = toPaise(nextAmount);
  expense.category = category ?? expense.category;
  expense.paidBy = nextPaidBy;
  expense.splitType = nextSplitType;
  expense.splits = buildSplits(nextAmount, nextSplitType, nextParticipants);
  expense.description = description ?? expense.description;
  expense.expenseDate = expenseDate ?? expense.expenseDate;
  await expense.save();

  res.json({ success: true, expense: presentExpense(expense) });
});

exports.deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw httpError(404, "Expense not found");
  const household = await requireHouseholdMember(expense.household, req.user._id);
  const admin = household.members.some((m) => String(m.user) === String(req.user._id) && m.role === "admin");
  if (String(expense.createdBy) !== String(req.user._id) && !admin) {
    throw httpError(403, "Only the creator or a household admin can delete this expense");
  }
  await expense.deleteOne();
  res.json({ success: true, message: "Expense deleted" });
});

exports.getSummary = asyncHandler(async (req, res) => {
  await requireHouseholdMember(req.params.householdId, req.user._id);
  const expenses = await Expense.find({ household: req.params.householdId }).lean();
  const totalPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);
  const byCategory = {};
  for (const e of expenses) byCategory[e.category] = (byCategory[e.category] || 0) + e.amountPaise;
  res.json({
    success: true,
    summary: {
      expenseCount: expenses.length,
      totalExpenses: fromPaise(totalPaise),
      byCategory: Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, fromPaise(v)]))
    }
  });
});
