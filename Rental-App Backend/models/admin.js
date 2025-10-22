const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    singleton: {
      type: String,
      default: "ADMIN_SINGLETON",
      immutable: true,
    },
  },
  { timestamps: true }
);

adminSchema.index({ singleton: 1 }, { unique: true });

const Admin = mongoose.model("Admin", adminSchema, "rent-admins");

module.exports = Admin;

