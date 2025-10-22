const express = require("express");
const User = require("../models/user");
const Booking = require("../models/booking");
const Vehicle = require("../models/vehicle");
const Driver = require("../models/driver");
const adminAuth = require("../middleware/adminAuth");
const router = express.Router();

// GET ALL USERS
router.get("/manageusers", async (req, res) => {
  try {
    const users = await User.find({})
      .select("-password") // Exclude password field
      .sort({ createdAt: -1 }); // Sort by newest first

    res.json({
      status: "success",
      message: "Users fetched successfully",
      data: users,
      count: users.length
    });
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch users",
      error: err.message
    });
  }
});

// GET ALL DRIVERS
router.get("/drivers", async (req, res) => {
  try {
    const drivers = await Driver.find({})
      .select("name email phone contact licenseNumber status")
      .sort({ createdAt: -1 }); // Sort by newest first

    res.json({
      status: "success",
      message: "Drivers fetched successfully",
      data: drivers,
      count: drivers.length
    });
  } catch (err) {
    console.error("Error fetching drivers:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch drivers",
      error: err.message
    });
  }
});

// DELETE USER BY ID
router.delete("/manageusers/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: "error",
        message: "User ID is required"
      });
    }

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found"
      });
    }

    res.json({
      status: "success",
      message: "User deleted successfully",
      data: user
    });
  } catch (err) {
    console.error("Error deleting user:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to delete user",
      error: err.message
    });
  }
});

// GET USER BY ID (Optional - for future use)
router.get("/manageusers/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found"
      });
    }

    res.json({
      status: "success",
      message: "User fetched successfully",
      data: user
    });
  } catch (err) {
    console.error("Error fetching user:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch user",
      error: err.message
    });
  }
});

// MONTHLY REPORT - Get total vehicle and driver rent for a selected month
router.get("/monthly-report", async (req, res) => {
  try {
    const { month, year } = req.query;

    // Default to current month if not provided
    let startDate, endDate, monthName;
    
    if (month && year) {
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59, 999);
      monthName = startDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    } else {
      // Use current month
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      monthName = startDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }

    // Fetch all bookings for the selected month
    const bookings = await Booking.find({
      createdAt: {
        $gte: startDate,
        $lte: endDate
      }
    })
    .populate("vehicleId", "name rentPerDay")
    .populate("driverId", "name chargePerDay")
    .populate("userId", "name")
    .sort({ createdAt: -1 });

    // Calculate totals and prepare lists
    let totalVehicleRent = 0;
    let totalDriverRent = 0;
    const vehicleRentList = [];
    const driverRentList = [];
    
    bookings.forEach(booking => {
      // Calculate days
      const start = new Date(booking.startDate);
      const end = new Date(booking.endDate);
      const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

      // Calculate vehicle rent
      const vehicleRent = booking.vehicleId ? booking.vehicleId.rentPerDay * days : 0;
      
      // Calculate driver rent (only if driver was needed and assigned)
      const driverRent = (booking.needDriver && booking.driverId && booking.driverId.chargePerDay) 
        ? booking.driverId.chargePerDay * days 
        : 0;

      totalVehicleRent += vehicleRent;
      totalDriverRent += driverRent;

      // Add to vehicle rent list
      if (vehicleRent > 0) {
        vehicleRentList.push({
          vehicleName: booking.vehicleId.name,
          rentAmount: vehicleRent,
          date: booking.createdAt.toLocaleDateString("en-US"),
          days: days
        });
      }

      // Add to driver rent list
      if (driverRent > 0) {
        driverRentList.push({
          driverName: booking.driverId.name,
          rentAmount: driverRent,
          date: booking.createdAt.toLocaleDateString("en-US"),
          days: days
        });
      }
    });

    const totalEarnings = totalVehicleRent - totalDriverRent; // Profit after paying drivers

    console.log(`✅ Monthly report generated for ${monthName}`);

    res.json({
      status: "success",
      month: monthName,
      totalVehicleRent: totalVehicleRent,
      totalDriverRent: totalDriverRent,
      totalEarnings: totalEarnings, // Net profit
      vehicleRentList: vehicleRentList,
      driverRentList: driverRentList,
      count: bookings.length
    });

  } catch (err) {
    console.error("Error fetching monthly report:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch monthly report",
      error: err.message
    });
  }
});

module.exports = router;
