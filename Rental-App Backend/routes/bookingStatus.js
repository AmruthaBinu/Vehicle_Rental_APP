const express = require("express");
const Booking = require("../models/booking");
const { sendBookingAccepted, sendBookingRejected } = require("../services/emailService");
const router = express.Router();

// UPDATE BOOKING STATUS (Accept/Reject by Driver)
router.put("/:bookingId/status", async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status, driverId } = req.body;

    if (!bookingId || !status) {
      return res.status(400).json({
        status: "error",
        message: "Booking ID and status are required"
      });
    }

    // Validate status
    if (!["pending", "accepted", "rejected", "completed"].includes(status)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid status value"
      });
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        status: "error",
        message: "Booking not found"
      });
    }

    // Verify driver is assigned to this booking
    if (driverId && booking.driverId && booking.driverId.toString() !== driverId) {
      return res.status(403).json({
        status: "error",
        message: "You are not authorized to update this booking"
      });
    }

    // Update booking status
    booking.status = status;
    await booking.save();

    // Populate booking details for email
    await booking.populate("userId vehicleId driverId");

    // Send email notifications
    console.log('📧 Attempting to send email notification...');
    console.log('Status:', status);
    console.log('User email:', booking.userId?.email);
    
    if (status === "accepted" && booking.userId && booking.driverId) {
      console.log('Sending acceptance email...');
      await sendBookingAccepted(
        booking.userId.email,
        booking.userId.name,
        {
          vehicleName: booking.vehicleId?.name || "N/A",
          driverName: booking.driverId?.name || "N/A",
          driverPhone: booking.driverId?.contact || booking.driverId?.phone || "N/A",
          startDate: new Date(booking.startDate).toLocaleDateString(),
          pickupLocation: booking.pickupLocation
        }
      );
    } else if (status === "rejected" && booking.userId) {
      console.log('Sending rejection email...');
      await sendBookingRejected(
        booking.userId.email,
        booking.userId.name,
        {
          vehicleName: booking.vehicleId?.name || "N/A",
          startDate: new Date(booking.startDate).toLocaleDateString()
        }
      );
    } else {
      console.log('⚠️ Email not sent. Conditions not met.');
      console.log('userId exists:', !!booking.userId);
      console.log('driverId exists:', !!booking.driverId);
    }

    res.json({
      status: "success",
      message: `Booking ${status} successfully. Email notification sent.`,
      data: booking
    });
  } catch (err) {
    console.error("Error updating booking status:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to update booking status",
      error: err.message
    });
  }
});

// GET PENDING BOOKINGS FOR DRIVER
router.get("/driver/:driverId/pending", async (req, res) => {
  try {
    const { driverId } = req.params;

    const pendingBookings = await Booking.find({
      driverId: driverId,
      status: "pending"
    })
      .populate("userId", "name email phone")
      .populate("vehicleId", "name model regNumber")
      .sort({ createdAt: -1 });

    res.json({
      status: "success",
      message: "Pending bookings fetched successfully",
      data: pendingBookings,
      count: pendingBookings.length
    });
  } catch (err) {
    console.error("Error fetching pending bookings:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch pending bookings",
      error: err.message
    });
  }
});

module.exports = router;
