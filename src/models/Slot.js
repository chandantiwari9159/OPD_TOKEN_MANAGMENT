const mongoose = require("mongoose");

const slotSchema = new mongoose.Schema({
  doctorId: mongoose.Schema.Types.ObjectId,
  time: String,
  maxCapacity: Number,
  currentCount: { type: Number, default: 0 }
});

module.exports = mongoose.model("Slot", slotSchema);
