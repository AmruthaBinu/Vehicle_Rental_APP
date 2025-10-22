const express = require("express");
const Driver = require("../models/driver");
const Bcrypt = require("bcrypt");
const multer = require("multer");
const path = require("path");
const router = express.Router();

// Configure multer for license photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName = "license-" + Date.now() + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only images (jpg, png) and PDF files are allowed"));
    }
  }
});

// GET DRIVER PROFILE BY ID
router.get("/profile/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: "error",
        message: "Driver ID is required"
      });
    }

    const driver = await Driver.findById(id).select("-password");

    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver not found"
      });
    }

    res.json({
      status: "success",
      message: "Driver profile fetched successfully",
      data: driver
    });
  } catch (err) {
    console.error("Error fetching driver profile:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch driver profile",
      error: err.message
    });
  }
});

// UPDATE DRIVER PROFILE BY ID
router.put("/profile/:id", upload.single("licensePhoto"), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, licenseNumber, licenseType, experience, password } = req.body;

    const driver = await Driver.findById(id);
    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver not found"
      });
    }

    // Check email uniqueness if changed
    if (email && email !== driver.email) {
      const emailExists = await Driver.findOne({ email });
      if (emailExists) {
        return res.status(409).json({
          status: "error",
          message: "Email already in use"
        });
      }
    }

    // Prepare update data
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (phone) updateData.phone = phone;
    if (address) updateData.address = address;
    if (licenseNumber) updateData.licenseNumber = licenseNumber;
    if (licenseType) updateData.licenseType = licenseType;
    if (experience) updateData.experience = experience;
    
    // If new license photo uploaded
    if (req.file) {
      updateData.licensePhoto = req.file.filename;
    }

    // If password provided, hash it
    if (password && password.trim() !== "") {
      updateData.password = Bcrypt.hashSync(password, 10);
    }

    const updatedDriver = await Driver.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).select("-password");

    res.json({
      status: "success",
      message: "Profile updated successfully",
      data: updatedDriver
    });
  } catch (err) {
    console.error("Error updating driver profile:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to update profile",
      error: err.message
    });
  }
});

module.exports = router;
