const express = require("express");
const User = require("../models/user");
const Bcrypt = require("bcrypt");
const router = express.Router();

// GET USER PROFILE BY ID
router.get("/profile/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: "error",
        message: "User ID is required"
      });
    }

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found"
      });
    }

    res.json({
      status: "success",
      message: "User profile fetched successfully",
      data: user
    });
  } catch (err) {
    console.error("Error fetching user profile:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to fetch user profile",
      error: err.message
    });
  }
});

// UPDATE USER PROFILE BY ID
router.put("/profile/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, password } = req.body;

    if (!id) {
      return res.status(400).json({
        status: "error",
        message: "User ID is required"
      });
    }

    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found"
      });
    }

    // If email is being changed, check if it's already taken
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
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

    // If password is provided, hash it
    if (password && password.trim() !== "") {
      updateData.password = Bcrypt.hashSync(password, 10);
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).select("-password");

    res.json({
      status: "success",
      message: "Profile updated successfully",
      data: updatedUser
    });
  } catch (err) {
    console.error("Error updating user profile:", err);
    res.status(500).json({
      status: "error",
      message: "Failed to update profile",
      error: err.message
    });
  }
});

module.exports = router;
