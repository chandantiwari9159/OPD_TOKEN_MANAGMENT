const express = require("express");
const Slot = require("../models/Slot");

const router = express.Router();

// CREATE SLOT
router.post("/", async (req, res) => {
  const slot = await Slot.create(req.body);
  console.log("⏰ Slot created:", slot.time);
  res.json(slot);
});

// GET ALL
router.get("/", async (req, res) => {
  const slots = await Slot.find();

  console.log("\n⏰ ALL SLOTS");
  slots.forEach(s =>
    console.log(`${s.time} → ${s.currentCount}/${s.maxCapacity}`)
  );

  res.json(slots);
});

module.exports = router;
