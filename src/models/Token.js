const mongoose = require("mongoose");

const tokenSchema = new mongoose.Schema(
  {
    patientName: String,
    doctorId: mongoose.Schema.Types.ObjectId,
    slotId: mongoose.Schema.Types.ObjectId,
    source: String,
    priorityScore: Number,
    tokenNumber: Number,
    isOverflow: Boolean,
    status: { type: String, default: "ACTIVE" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Token", tokenSchema);
