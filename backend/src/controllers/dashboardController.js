const Expense = require("../models/Expense");
const Task = require("../models/Task");
const Settlement = require("../models/Settlement");
const asyncHandler = require("../utils/asyncHandler");
const { requireHouseholdMember } = require("../middleware/householdAccess");
const { calculateBalances } = require("../services/settlementService");
const { fromPaise } = require("../utils/money");

exports.getDashboard = asyncHandler(async (req, res) => {
  const household = await requireHouseholdMember(req.params.householdId, req.user._id);
  const [expenses, pendingTasks, completedTasks, pendingPayments, balances] = await Promise.all([
    Expense.find({ household: household._id }).select("amountPaise"),
    Task.countDocuments({ household: household._id, status: { $in: ["pending", "in_progress"] } }),
    Task.countDocuments({ household: household._id, status: "completed" }),
    Settlement.countDocuments({ household: household._id, status: "pending" }),
    calculateBalances(household._id)
  ]);
  
  const totalPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);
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
      balances: household.members.map((m) => ({
        user: m.user, netBalance: fromPaise(balances.get(String(m.user)) || 0)
      }))
    }
  });
});
