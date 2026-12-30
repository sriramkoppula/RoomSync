const Expense = require("../models/Expense");
const Task = require("../models/Task");
const Settlement = require("../models/Settlement");
const asyncHandler = require("../utils/asyncHandler");
const { requireHouseholdMember } = require("../middleware/householdAccess");
const { calculateBalances } = require("../services/settlementService");
const { fromPaise } = require("../utils/money");

exports.getDashboard = asyncHandler(async (req, res) => {
  const household = await requireHouseholdMember(req.params.householdId, req.user._id);
  await household.populate("members.user", "name email profileImage");
  const [expenses, recentExpenses, recentSettlements, pendingTasks, completedTasks, pendingPayments, balances] = await Promise.all([
    Expense.find({ household: household._id }).select("amountPaise category"),
    Expense.find({ household: household._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("title amountPaise paidBy createdAt")
      .populate("paidBy", "name")
      .lean(),
    Settlement.find({ household: household._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("fromUser toUser amountPaise status createdAt")
      .populate("fromUser", "name")
      .populate("toUser", "name")
      .lean(),
    Task.countDocuments({ household: household._id, status: { $in: ["pending", "in_progress"] } }),
    Task.countDocuments({ household: household._id, status: "completed" }),
    Settlement.countDocuments({ household: household._id, status: "pending" }),
    calculateBalances(household._id)
  ]);

  const totalPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);
  const byCategoryPaise = {};
  for (const e of expenses) {
    const key = String(e.category || "other").toLowerCase();
    byCategoryPaise[key] = (byCategoryPaise[key] || 0) + e.amountPaise;
  }

  const formatInr = (paise) => `₹${fromPaise(paise).toFixed(2)}`;
  const expenseActivities = recentExpenses.map((e) => {
    const payer = e.paidBy?.name || "A roommate";
    return {
      id: String(e._id),
      type: "Expense",
      description: `${payer} added "${e.title}" (${formatInr(e.amountPaise)})`,
      createdAt: e.createdAt
    };
  });
  const settlementActivities = recentSettlements.map((s) => {
    const fromName = s.fromUser?.name || "A roommate";
    const toName = s.toUser?.name || "a roommate";
    return {
      id: String(s._id),
      type: "Settlement",
      description: `${fromName} recorded payment to ${toName} (${formatInr(s.amountPaise)}) — ${s.status}`,
      createdAt: s.createdAt
    };
  });
  const recentActivities = [...expenseActivities, ...settlementActivities]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    success: true,
    data: {
      householdName: household.name,
      totalRoommates: household.members.length,
      totalExpenseRecords: expenses.length,
      totalExpenses: fromPaise(totalPaise),
      pendingTasks,
      completedTasks,
      pendingPayments,
      expensesByCategory: Object.entries(byCategoryPaise).map(([category, paise]) => ({
        category,
        total: fromPaise(paise)
      })),
      balances: household.members.map((m) => ({
        user: m.user,
        netBalance: fromPaise(balances.get(String(m.user?._id || m.user)) || 0)
      })),
      recentActivities
    }
  });
});
