const Task = require("../models/Task");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const { requireHouseholdMember } = require("../middleware/householdAccess");

exports.createTask = asyncHandler(async (req, res) => {
  const { householdId, title, description, assignedTo, dueDate, priority = "medium" } = req.body;
  const household = await requireHouseholdMember(householdId, req.user._id);
  if (!title || !assignedTo || !dueDate) throw httpError(400, "householdId, title, assignedTo and dueDate are required");
  const isMember = household.members.some((m) => String(m.user) === String(assignedTo));
  if (!isMember) throw httpError(400, "Assigned user must belong to this household");

  const task = await Task.create({
    household: householdId, title, description, assignedTo, assignedBy: req.user._id, dueDate, priority
  });
  res.status(201).json({ success: true, task });
});

exports.getTasks = asyncHandler(async (req, res) => {
  await requireHouseholdMember(req.params.householdId, req.user._id);
  const filter = { household: req.params.householdId };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;
  const tasks = await Task.find(filter).sort({ dueDate: 1 })
    .populate("assignedTo", "name email").populate("assignedBy", "name email");
  res.json({ success: true, count: tasks.length, tasks });
});

exports.updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw httpError(404, "Task not found");
  const household = await requireHouseholdMember(task.household, req.user._id);
  const isAdmin = household.members.some((m) => String(m.user) === String(req.user._id) && m.role === "admin");
  const isAssignee = String(task.assignedTo) === String(req.user._id);
  const isCreator = String(task.assignedBy) === String(req.user._id);
  if (!isAdmin && !isAssignee && !isCreator) throw httpError(403, "You cannot update this task");

  const allowed = ["title", "description", "dueDate", "priority", "status"];
  for (const key of allowed) if (req.body[key] !== undefined) task[key] = req.body[key];

  if (req.body.assignedTo) {
    if (!household.members.some((m) => String(m.user) === String(req.body.assignedTo))) {
      throw httpError(400, "Assigned user must belong to this household");
    }
    task.assignedTo = req.body.assignedTo;
  }
  await task.save();
  res.json({ success: true, task });
});

exports.updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw httpError(404, "Task not found");
  await requireHouseholdMember(task.household, req.user._id);
  if (String(task.assignedTo) !== String(req.user._id)) {
    throw httpError(403, "Only the assigned roommate can update task status");
  }
  const allowed = ["pending", "in_progress", "completed"];
  if (!allowed.includes(req.body.status)) throw httpError(400, "Invalid task status");
  task.status = req.body.status;
  await task.save();
  res.json({ success: true, task });
});

exports.deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw httpError(404, "Task not found");
  const household = await requireHouseholdMember(task.household, req.user._id);
  const admin = household.members.some((m) => String(m.user) === String(req.user._id) && m.role === "admin");
  if (!admin && String(task.assignedBy) !== String(req.user._id)) throw httpError(403, "Only task creator or admin can delete it");
  await task.deleteOne();
  res.json({ success: true, message: "Task deleted" });
});
