const express = require("express");
const Doctor = require("../models/Doctor");

const router = express.Router();

// CREATE
router.post("/", async (req, res) => {
  const doctor = await Doctor.create(req.body);
  console.log("👨‍⚕️ Doctor created:", doctor.name);
  res.json(doctor);
});

// GET ALL
router.get("/", async (req, res) => {
  const doctors = await Doctor.find();

  console.log("\n👨‍⚕️ ALL DOCTORS");
  doctors.forEach((d, i) =>
    console.log(`${i + 1}. ${d.name} | ${d.department}`)
  );

  res.json(doctors);
});

module.exports = router;
