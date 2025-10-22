const express = require("express");
const Booking = require("../models/booking");
const router = express.Router();

// GET DRIVER EARNINGS
router.get("/:id/earnings", async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: "error",
        message: "Driver ID is required"
      });
    }

    // Fetch all bookings for this driver
    const bookings = await Booking.find({ driverId: id })
      .populate("vehicleId", "name model regNumber")
      .populate("userId", "name email phone")
      .sort({ tripDate: -1 });

    // Calculate total earnings
    const totalEarnings = bookings.reduce((sum, booking) => {
      return sum + (booking.totalPrice || booking.fare || 0);
    }, 0);

    res.json({
      status: "success",
      message: "Earnings fetched successfully",
      data: {
        bookings: bookings,
        totalEarnings: totalEarnings,
        totalTrips: bookings.length
      }
    });
  } catch (err) {
    console.error("Error fetching driver earnings:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch earnings",
      error: err.message
    });
  }
});

module.exports = router;
