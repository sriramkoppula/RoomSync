const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  household: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Household", 
    required: true, 
    index: true 
  },
  title: { 
    type: String, 
    required: true, 
    trim: true, 
    maxlength: 120 
  },
  description: { 
    type: String, 
    default: "", 
    maxlength: 500 
  },
  assignedTo: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  assignedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  dueDate: { 
    type: Date, 
    required: true 
  },
  status: { 
    type: String, 
    enum: ["pending", "in_progress", "completed"], 
    default: "pending" 
  },
  priority: { 
    type: String, 
    enum: ["low", "medium", "high"], 
    default: "medium" 
  }
}, { timestamps: true });

module.exports = mongoose.model("Task", taskSchema);
