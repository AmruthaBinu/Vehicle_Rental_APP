const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  contact: { type: String },
  licenseNumber: { type: String },
  licenseType: { type: String, default: "LMV" },
  experience: { type: Number, default: 0 },
  rating: { type: Number, default: 5 },
  status: { type: String, default: "available" },
  chargePerDay: { type: Number, default: 500 } // Driver salary per day
});

const Driver = mongoose.model("Driver", driverSchema);

module.exports = Driver;
