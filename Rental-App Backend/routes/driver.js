const express = require("express");
const router = express.Router();
const Driver = require("../models/driver");

router.get("/getall", async (req, res) => {
  try {
    const drivers = await Driver.find({ status: "available" });
    res.json({ status: "success", data: drivers });
  } catch (err) {
    console.error("Error fetching drivers:", err);
    res.status(500).json({ status: "error", message: "Failed to fetch drivers" });
  }
});

module.exports = router;
