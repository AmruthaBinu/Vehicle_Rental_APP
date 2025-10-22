const express = require("express");
const mongoose = require("mongoose");
const Booking = require("../models/booking");
const Vehicle = require("../models/vehicle");
const Driver = require("../models/driver");
const User = require("../models/user");
const { sendBookingConfirmation, sendDriverNotification, sendBookingAccepted, sendBookingRejected } = require("../services/emailService");
const router = express.Router();

const expireOldBookings = async () => {
  try {
    const now = new Date();
    const expiredBookings = await Booking.find({ 
      endDate: { $lt: now }, 
      status: { $in: ["pending", "confirmed", "accepted"] }
    });

    for (let booking of expiredBookings) {
      booking.status = "completed";
      await booking.save();

      if (booking.vehicleId) {
        await Vehicle.findByIdAndUpdate(booking.vehicleId, { status: "available" });
      }

      if (booking.needDriver && booking.driverId) {
        await Driver.findByIdAndUpdate(booking.driverId, { status: "available" });
      }
    }

    if (expiredBookings.length > 0) {
      console.log(`${expiredBookings.length} bookings auto-completed`);
    }
  } catch (err) {
    console.error("Error expiring bookings:", err);
  }
};

// CREATE BOOKING
router.post("/create", async (req, res) => {
  try {
    const { userId, vehicleId, startDate, endDate, pickupLocation, dropoffLocation, needDriver, driverId, altContact } = req.body;

    if (!userId || !vehicleId || !startDate || !endDate || !pickupLocation || !dropoffLocation) {
      return res.status(400).json({ status: "error", message: "Missing required fields" });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start) || isNaN(end) || end <= start) {
      return res.status(400).json({ status: "error", message: "Invalid booking dates" });
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ status: "error", message: "Vehicle not found" });

    // Check overlapping vehicle booking
    const overlapping = await Booking.findOne({
      vehicleId: new mongoose.Types.ObjectId(vehicleId),
      status: { $in: ["pending", "confirmed", "accepted"] },
      $and: [
        { startDate: { $lt: end } },
        { endDate: { $gt: start } }
      ]
    });

    if (overlapping) {
      return res.status(400).json({ status: "error", message: "Vehicle is already booked for these dates" });
    }

    let driverObjectId = null;
    if (needDriver) {
      if (!driverId) return res.status(400).json({ status: "error", message: "Driver not selected" });

      driverObjectId = new mongoose.Types.ObjectId(driverId);
      const driver = await Driver.findById(driverObjectId);
      if (!driver) return res.status(400).json({ status: "error", message: "Driver not found" });

      const driverOverlap = await Booking.findOne({
        driverId: driverObjectId,
        status: { $in: ["pending", "confirmed", "accepted"] },
        $and: [
          { startDate: { $lt: end } },
          { endDate: { $gt: start } }
        ]
      });

      if (driverOverlap) return res.status(400).json({ status: "error", message: "Driver is already booked for these dates" });
    }

    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    const totalPrice = days * vehicle.rentPerDay;

    const booking = new Booking({
      userId: new mongoose.Types.ObjectId(userId),
      vehicleId: new mongoose.Types.ObjectId(vehicleId),
      startDate,
      endDate,
      pickupLocation,
      dropoffLocation,
      altContact: altContact || "",
      needDriver: !!needDriver,
      driverId: needDriver ? driverObjectId : null,
      totalPrice,
      status: "pending",
    });

    await booking.save();
    await Vehicle.findByIdAndUpdate(vehicleId, { status: "booked" });

    if (needDriver && driverObjectId) {
      await Driver.findByIdAndUpdate(driverObjectId, { status: "busy" });
    }

    // Send email notifications (non-blocking)
    try {
      const user = await User.findById(userId);
      const driver = needDriver ? await Driver.findById(driverObjectId) : null;

      // Send confirmation to user
      if (user && user.email) {
        await sendBookingConfirmation(
          user.email,
          user.name,
          {
            vehicleName: vehicle.name,
            startDate: start.toLocaleDateString(),
            endDate: end.toLocaleDateString(),
            pickupLocation,
            totalPrice,
            driverName: driver ? driver.name : null
          }
        );
      }

      // Send notification to driver if assigned
      if (driver && driver.email) {
        await sendDriverNotification(
          driver.email,
          driver.name,
          {
            vehicleName: vehicle.name,
            userName: user.name,
            userPhone: altContact || user.phone || user.contact || "N/A",
            startDate: start.toLocaleDateString(),
            endDate: end.toLocaleDateString(),
            pickupLocation,
            dropoffLocation
          }
        );
        console.log(`📧 Booking email sent to driver: ${driver.email}`);
      }
    } catch (emailError) {
      console.error("Email notification error:", emailError);
      // Continue even if email fails - booking is still created
    }

    res.json({ status: "success", message: "Booking created successfully!", bookingId: booking._id, data: booking });
  } catch (err) {
    console.error("Create booking error:", err);
    const errorMessage = err.message || "Server error while creating booking";
    res.status(500).json({ status: "error", message: errorMessage, details: err.toString() });
  }
});

// CONFIRM PAYMENT
router.post("/confirm-payment", async (req, res) => {
  try {
    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ status: "error", message: "Booking ID is required" });

    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      { status: "confirmed" },
      { new: true }
    );

    if (!booking) return res.status(404).json({ status: "error", message: "Booking not found" });

    if (booking.vehicleId) await Vehicle.findByIdAndUpdate(booking.vehicleId, { status: "booked" });
    if (booking.needDriver && booking.driverId) await Driver.findByIdAndUpdate(booking.driverId, { status: "busy" });

    res.json({ status: "success", message: "Payment successful, booking confirmed!", data: booking });
  } catch (err) {
    console.error("Payment confirmation error:", err);
    res.status(500).json({ status: "error", message: "Server error while confirming payment" });
  }
});

// CANCEL BOOKING WITH REFUND CALCULATION
router.put("/cancel/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ status: "error", message: "Booking not found" });

    if (booking.status === "canceled") return res.status(400).json({ status: "error", message: "Booking already canceled" });

    // Check if cancellation is allowed (at least 1 day before start date)
    const now = new Date();
    const startDate = new Date(booking.startDate);
    const diffTime = startDate - now;
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    if (diffDays < 1) {
      return res.status(400).json({ 
        status: "error", 
        message: "Cannot cancel booking. Cancellations must be made at least 1 day before the start date." 
      });
    }

    // Calculate refund based on cancellation timing
    let cancellationFeePercentage = 0;
    
    if (diffDays >= 7) {
      // 7+ days before: 10% cancellation fee
      cancellationFeePercentage = 10;
    } else if (diffDays >= 3) {
      // 3-7 days before: 25% cancellation fee
      cancellationFeePercentage = 25;
    } else if (diffDays >= 1) {
      // 1-3 days before: 40% cancellation fee
      cancellationFeePercentage = 40;
    }

    const cancellationFee = (booking.totalPrice * cancellationFeePercentage) / 100;
    const refundAmount = booking.totalPrice - cancellationFee;

    // Update booking with cancellation details
    booking.status = "canceled";
    booking.cancellationFee = cancellationFee;
    booking.refundAmount = refundAmount;
    booking.canceledAt = now;
    await booking.save();

    // Free up vehicle and driver
    if (booking.vehicleId) await Vehicle.findByIdAndUpdate(booking.vehicleId, { status: "available" });
    if (booking.needDriver && booking.driverId) await Driver.findByIdAndUpdate(booking.driverId, { status: "available" });

    res.json({ 
      status: "success", 
      message: "Booking canceled successfully", 
      data: booking,
      refundDetails: {
        totalPrice: booking.totalPrice,
        cancellationFee: cancellationFee,
        cancellationFeePercentage: cancellationFeePercentage,
        refundAmount: refundAmount,
        daysBeforeBooking: Math.ceil(diffDays)
      }
    });
  } catch (err) {
    console.error("Cancel booking error:", err);
    res.status(500).json({ status: "error", message: "Server error while canceling booking" });
  }
});

// GET BOOKINGS BY USER
router.get("/user/:userId", async (req, res) => {
  try {
    await expireOldBookings();
    const bookings = await Booking.find({ userId: new mongoose.Types.ObjectId(req.params.userId) })
      .populate("vehicleId")
      .populate("driverId");

    res.json({ status: "success", data: bookings });
  } catch (err) {
    console.error("Fetch bookings error:", err);
    res.status(500).json({ status: "error", message: "Server error while fetching bookings" });
  }
});

// GET BOOKINGS BY DRIVER
router.get("/driver/:driverId", async (req, res) => {
  try {
    const { driverId } = req.params;
    if (!driverId) return res.status(400).json({ status: "error", message: "Invalid driver ID", data: [] });

    await expireOldBookings();
    const bookings = await Booking.find({ driverId: new mongoose.Types.ObjectId(driverId) })
      .populate({ path: "vehicleId", select: "name type model rentPerDay picture status" })
      .populate({ path: "userId", select: "name email phone" });

    if (!bookings || bookings.length === 0) return res.json({ status: "success", message: "No bookings found for this driver", data: [] });

    res.json({ status: "success", data: bookings });
  } catch (err) {
    console.error("Fetch bookings by driver error:", err);
    res.status(500).json({ status: "error", message: "Server error while fetching driver bookings" });
  }
});

// DRIVER ACCEPT BOOKING
router.put("/accept/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("vehicleId")
      .populate("driverId")
      .populate("userId");
    
    if (!booking) return res.status(404).json({ status: "error", message: "Booking not found" });

    if (booking.driverResponse !== "Pending") {
      return res.status(400).json({ status: "error", message: "Booking has already been responded to" });
    }

    // Update booking
    booking.status = "accepted";
    booking.driverResponse = "Accepted";
    await booking.save();

    if (booking.driverId) await Driver.findByIdAndUpdate(booking.driverId, { status: "busy" });

    // Log acceptance
    console.log(`✅ Driver ${booking.driverId._id} accepted booking ${booking._id}`);

    // Send email to user
    try {
      if (booking.userId && booking.userId.email) {
        await sendBookingAccepted(
          booking.userId.email,
          booking.userId.name,
          {
            vehicleName: booking.vehicleId.name,
            driverName: booking.driverId.name,
            driverPhone: booking.driverId.phone || booking.driverId.contact || "N/A",
            startDate: new Date(booking.startDate).toLocaleDateString(),
            pickupLocation: booking.pickupLocation
          }
        );
        console.log(`✅ Email sent to user ${booking.userId.email}`);
      }
    } catch (emailError) {
      console.error("Email notification error:", emailError);
    }

    res.json({ status: "success", message: "Booking accepted successfully", data: booking });
  } catch (err) {
    console.error("Driver accept booking error:", err);
    res.status(500).json({ status: "error", message: "Server error while accepting booking" });
  }
});

// DRIVER REJECT BOOKING
router.put("/reject/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("vehicleId")
      .populate("driverId")
      .populate("userId");
    
    if (!booking) return res.status(404).json({ status: "error", message: "Booking not found" });

    if (booking.driverResponse !== "Pending") {
      return res.status(400).json({ status: "error", message: "Booking has already been responded to" });
    }

    // Update booking - mark as rejected but keep vehicle reserved for reassignment
    booking.status = "rejected";
    booking.driverResponse = "Rejected";
    await booking.save();

    // Free up the driver but keep vehicle booked for potential driver reassignment
    if (booking.driverId) await Driver.findByIdAndUpdate(booking.driverId, { status: "available" });

    // Log rejection
    console.log(`❌ Driver ${booking.driverId._id} rejected booking ${booking._id}`);

    // Send email to user
    try {
      if (booking.userId && booking.userId.email) {
        await sendBookingRejected(
          booking.userId.email,
          booking.userId.name,
          {
            vehicleName: booking.vehicleId.name,
            startDate: new Date(booking.startDate).toLocaleDateString()
          }
        );
        console.log(`✅ Email sent to user ${booking.userId.email}`);
      }
    } catch (emailError) {
      console.error("Email notification error:", emailError);
    }

    res.json({ status: "success", message: "Booking rejected successfully", data: booking });
  } catch (err) {
    console.error("Driver reject booking error:", err);
    res.status(500).json({ status: "error", message: "Server error while rejecting booking" });
  }
});

// REASSIGN DRIVER TO REJECTED BOOKING
router.put("/reassign-driver/:id", async (req, res) => {
  try {
    const { driverId } = req.body;
    const bookingId = req.params.id;

    if (!driverId) {
      return res.status(400).json({ status: "error", message: "Driver ID is required" });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ status: "error", message: "Booking not found" });
    }

    // Only allow reassignment for rejected bookings
    if (booking.status !== "rejected") {
      return res.status(400).json({ 
        status: "error", 
        message: "Can only reassign driver for rejected bookings" 
      });
    }

    const newDriverObjectId = new mongoose.Types.ObjectId(driverId);
    const driver = await Driver.findById(newDriverObjectId);
    if (!driver) {
      return res.status(404).json({ status: "error", message: "Driver not found" });
    }

    // Check if new driver is available for these dates
    const start = new Date(booking.startDate);
    const end = new Date(booking.endDate);

    const driverOverlap = await Booking.findOne({
      driverId: newDriverObjectId,
      status: { $in: ["pending", "confirmed", "accepted"] },
      $and: [
        { startDate: { $lt: end } },
        { endDate: { $gt: start } }
      ]
    });

    if (driverOverlap) {
      return res.status(400).json({ 
        status: "error", 
        message: "This driver is already booked for these dates" 
      });
    }

    // Update booking with new driver
    booking.driverId = newDriverObjectId;
    booking.status = "pending";
    booking.driverResponse = "Pending";
    await booking.save();

    // Update vehicle status to booked
    await Vehicle.findByIdAndUpdate(booking.vehicleId, { status: "booked" });

    // Send notification to new driver
    try {
      const user = await User.findById(booking.userId);
      const vehicle = await Vehicle.findById(booking.vehicleId);

      if (driver.email) {
        await sendDriverNotification(
          driver.email,
          driver.name,
          {
            vehicleName: vehicle.name,
            userName: user.name,
            userPhone: booking.altContact || user.phone || user.contact || "N/A",
            startDate: start.toLocaleDateString(),
            endDate: end.toLocaleDateString(),
            pickupLocation: booking.pickupLocation,
            dropoffLocation: booking.dropoffLocation
          }
        );
        console.log(`📧 Reassignment notification sent to driver: ${driver.email}`);
      }
    } catch (emailError) {
      console.error("Email notification error:", emailError);
    }

    res.json({ 
      status: "success", 
      message: "Driver reassigned successfully! Waiting for new driver confirmation.", 
      data: booking 
    });
  } catch (err) {
    console.error("Reassign driver error:", err);
    res.status(500).json({ status: "error", message: "Server error while reassigning driver" });
  }
});

module.exports = router;
