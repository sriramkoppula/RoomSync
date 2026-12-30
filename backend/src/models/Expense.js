const mongoose = require("mongoose");

const splitSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  sharePaise: { type: Number, required: true, min: 0 }
}, { _id: false });

const expenseSchema = new mongoose.Schema({
  household: { type: mongoose.Schema.Types.ObjectId, ref: "Household", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  amountPaise: { type: Number, required: true, min: 1 },
  category: {
    type: String,
    enum: ["rent", "groceries", "electricity", "water", "internet", "maintenance", "transport", "other"],
    default: "other",
    lowercase: true,
    trim: true
  },
  paidBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  splitType: { type: String, enum: ["equal", "custom", "percentage"], default: "equal" },
  splits: { type: [splitSchema], required: true },
  description: { type: String, default: "", maxlength: 500 },
  expenseDate: { type: Date, default: Date.now },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Expense", expenseSchema);
