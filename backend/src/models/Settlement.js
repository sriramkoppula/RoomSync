const mongoose = require("mongoose");

const settlementSchema = new mongoose.Schema({
  household: { type: mongoose.Schema.Types.ObjectId, ref: "Household", required: true, index: true },
  fromUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  toUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amountPaise: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ["pending", "completed", "rejected"], default: "pending" },
  paymentMethod: { type: String, enum: ["cash", "upi", "bank_transfer", "other"], default: "other" },
  note: { type: String, default: "", maxlength: 250 },
  confirmedAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Settlement", settlementSchema);
