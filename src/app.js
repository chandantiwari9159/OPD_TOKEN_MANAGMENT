
const express = require("express");
const mongoose = require("mongoose");

const app = express();
app.use(express.json());

mongoose.connect("mongodb://127.0.0.1:27017/opdtoken")
  .then(() => console.log("🟢 MongoDB Connected"))
  .catch(err => console.log("🔴 DB Error", err));

app.use("/doctors", require("./routes/doctor.routes"));
app.use("/slots", require("./routes/slot.routes"));
app.use("/tokens", require("./routes/token.routes"));

module.exports = app;
