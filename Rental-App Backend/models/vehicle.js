const mongoose = require("mongoose");

const vehicleSchema = mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, required: true },
  model: { type: String, required: true },
  regNumber: { type: String, required: true, unique: true },
  rentPerDay: { type: Number, required: true },
  status: { type: String, default: "available" },
  picture: { type: String }
});

const Vehicle = mongoose.model("Vehicle", vehicleSchema);

module.exports = Vehicle;