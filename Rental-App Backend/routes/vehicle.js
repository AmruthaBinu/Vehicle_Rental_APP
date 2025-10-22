const express = require("express");
const Vehicle = require("../models/vehicle");
const Booking = require("../models/booking");
const Driver = require("../models/driver");
const multer = require("multer");
const path = require("path");
const router = express.Router();

// Function to expire old bookings and free up vehicles/drivers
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

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

// ADD VEHICLE
router.post("/add", upload.single("picture"), async (req, res) => {
  try {
    const { name, type, model, regNumber, rentPerDay, status } = req.body;

    if (!name || !type || !model || !regNumber || !rentPerDay) {
      return res.status(400).json({ status: "error", message: "Missing required fields" });
    }

    const exists = await Vehicle.findOne({ regNumber });
    if (exists) {
      return res.status(409).json({ status: "error", message: "Vehicle already exists" });
    }

    const vehicleData = {
      name,
      type,
      model,
      regNumber,
      rentPerDay,
      status: status || "available",
      picture: req.file ? req.file.path : undefined,
    };

    const vehicle = new Vehicle(vehicleData);
    await vehicle.save();

    res.json({ status: "success", message: "Vehicle added successfully", data: vehicle });
  } catch (err) {
    console.error("Add vehicle error:", err);
    res.status(500).json({ status: "error", message: "Server error while adding vehicle" });
  }
});

// UPDATE VEHICLE
router.put("/update/:id", upload.single("picture"), async (req, res) => {
  try {
    const vehicleData = { ...req.body };
    if (req.file) vehicleData.picture = req.file.path;

    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, vehicleData, { new: true });

    if (!vehicle) {
      return res.status(404).json({ status: "error", message: "Vehicle not found" });
    }

    res.json({ status: "success", message: "Vehicle updated successfully", data: vehicle });
  } catch (err) {
    console.error("Update vehicle error:", err);
    res.status(500).json({ status: "error", message: "Server error while updating vehicle" });
  }
});

// DELETE VEHICLE BY ID
router.delete("/delete/:id", async (req, res) => {
  const id = req.params.id;
  try {
    const deletedVehicle = await Vehicle.findByIdAndDelete(id);
    if (!deletedVehicle) return res.status(404).json({ message: "Vehicle not found" });

    res.json({ message: `Vehicle with ID ${id} deleted successfully` });
  } catch (err) {
    console.error("Delete vehicle error:", err);
    res.status(500).json({ message: "Failed to delete vehicle" });
  }
});

// GET ALL VEHICLES
router.get("/getall", async (req, res) => {
  try {
    // First, expire any old bookings
    await expireOldBookings();
    
    const vehicles = await Vehicle.find();
    
    // For each vehicle, get active booking info if booked
    const fullVehicles = await Promise.all(vehicles.map(async (v) => {
      let bookingInfo = null;
      
      if (v.status === "booked") {
        // Find active booking for this vehicle
        const activeBooking = await Booking.findOne({
          vehicleId: v._id,
          status: { $in: ["pending", "confirmed", "accepted"] }
        }).sort({ startDate: 1 }); // Get earliest upcoming booking
        
        if (activeBooking) {
          bookingInfo = {
            startDate: activeBooking.startDate,
            endDate: activeBooking.endDate,
            bookedUntil: activeBooking.endDate
          };
        } else {
          // If no active booking found but vehicle is marked as booked, fix it
          await Vehicle.findByIdAndUpdate(v._id, { status: "available" });
          v.status = "available";
        }
      }
      
      return {
        ...v._doc,
        picture: v.picture ? `http://localhost:3030/${v.picture}` : null,
        bookingInfo
      };
    }));

    res.json({ status: "success", data: fullVehicles });
  } catch (err) {
    console.error("Get vehicles error:", err);
    res.json({ status: "error", message: "Server error while fetching vehicles" });
  }
});

module.exports = router;
