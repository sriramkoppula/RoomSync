const mongoose = require("mongoose");

const memberSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  role: { 
    type: String, 
    enum: ["admin", "member"], 
    default: "member" 
  },
  joinedAt: { 
    type: Date, 
    default: Date.now 
  }
}, { 
  _id: false 
});

const householdSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true, 
    maxlength: 100 
  },
  address: { 
    type: String, 
    trim: true, 
    default: "" 
  },
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", required: true 
  },
  members: {
    type: [memberSchema],
    validate: [(v) => v.length > 0, "A household must have at least one member"]
  },
  inviteCode: { 
    type: String, 
    required: true, 
    unique: true, 
    uppercase: true 
  }
}, { 
  timestamps: true 
});

householdSchema.index({ "members.user": 1 });

module.exports = mongoose.model("Household", householdSchema);
