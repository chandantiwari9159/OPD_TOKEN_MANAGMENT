const express = require("express");
const Slot = require("../models/Slot");
const Token = require("../models/Token");
const getPriorityScore = require("../utils/priority");

const router = express.Router();

// BOOK TOKEN
router.post("/book", async (req, res) => {
  const { patientName, doctorId, slotId, source } = req.body;

  console.log("\n🎫 BOOK REQUEST:", patientName, source);

  const slot = await Slot.findById(slotId);
  if (!slot) return res.status(404).json({ message: "Slot not found" });

  console.log(`⏰ Slot ${slot.time}: ${slot.currentCount}/${slot.maxCapacity}`);

  const priorityScore = getPriorityScore(source);

  if (slot.currentCount < slot.maxCapacity) {
    const token = await Token.create({
      patientName,
      doctorId,
      slotId,
      source,
      priorityScore,
      tokenNumber: slot.currentCount + 1,
      isOverflow: false
    });

    slot.currentCount++;
    await slot.save();

    console.log("✅ Token allocated:", token.tokenNumber);
    return res.json(token);
  }

  if (source === "EMERGENCY") {
    const token = await Token.create({
      patientName,
      doctorId,
      slotId,
      source,
      priorityScore,
      tokenNumber: slot.currentCount + 1,
      isOverflow: true
    });

    console.log("🚨 Emergency overflow token created");
    return res.json(token);
  }

  console.log("❌ Slot full");
  res.status(400).json({ message: "Slot full" });
});

// VIEW QUEUE
router.get("/queue/:slotId", async (req, res) => {
  console.log("\n📋 QUEUE FOR SLOT:", req.params.slotId);

  const tokens = await Token.find({
    slotId: req.params.slotId,
    status: "ACTIVE"
  }).sort({
    isOverflow: -1,
    priorityScore: -1,
    createdAt: 1
  });

  tokens.forEach((t, i) =>
    console.log(`${i + 1}. ${t.patientName} | ${t.source}`)
  );

  res.json(tokens);
});

module.exports = router;