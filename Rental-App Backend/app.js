// Load environment variables FIRST before anything else
require("dotenv").config({ path: "./Token.env" });

const Express = require("express")
const Mongoose = require("mongoose")
const Cors = require("cors")
const Bcrypt = require("bcrypt")
const Jwt = require("jsonwebtoken")
const userModel = require("./models/user")
const driverModel = require("./models/driver")
const adminModel = require("./models/admin");
const vehicleRoutes = require("./routes/vehicle");
const bookingRoutes = require("./routes/booking");
const driverRoutes = require("./routes/driver");
const adminRoutes = require("./routes/admin");
const userRoutes = require("./routes/user");
const driverProfileRoutes = require("./routes/driverProfile");
const driverEarningsRoutes = require("./routes/driverEarnings");
const bookingStatusRoutes = require("./routes/bookingStatus");

let app = Express()

app.use(Express.json())
app.use(Cors())
app.use(Express.urlencoded({ extended: true }))

app.use("/vehicle", vehicleRoutes);
app.use("/booking", bookingRoutes);
app.use("/driver", driverRoutes);
app.use("/admin", adminRoutes);
app.use("/user", userRoutes);
app.use("/driverprofile", driverProfileRoutes);
app.use("/driver", driverEarningsRoutes);
app.use("/booking", bookingStatusRoutes);

const path = require("path");
const multer = require("multer");

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName = "license-" + Date.now() + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

app.use("/uploads", Express.static(path.join(__dirname, "uploads")));

// Set DNS resolution order to prefer IPv4
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

// MongoDB Connection with error handling
const connectDB = async () => {
  try {
    await Mongoose.connect(
      process.env.MONGODB_URI,
      {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        family: 4, // Use IPv4, skip trying IPv6
      }
    );
    console.log("✅ MongoDB connected successfully");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
    console.error("\nPossible solutions:");
    console.error("1. Check your internet connection");
    console.error("2. Verify MongoDB Atlas IP whitelist (add 0.0.0.0/0 for testing)");
    console.error("3. Check if VPN/Firewall is blocking MongoDB Atlas");
    console.error("4. Verify MongoDB credentials are correct");
    console.error("5. Try flushing DNS cache: ipconfig /flushdns");
    console.error("6. Try changing DNS to Google DNS (8.8.8.8, 8.8.4.4)\n");
    process.exit(1);
  }
};

connectDB();
// Admin Signup
app.post("/admin/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ status: "error", message: "Missing fields" });
    }

    const exists = await adminModel.findOne({});
    if (exists) {
      return res.status(403).json({
        status: "error",
        message: "Admin already exists. Only one admin account is allowed.",
      });
    }

    const hashed = Bcrypt.hashSync(password, 10);
    const admin = new adminModel({ name, email, password: hashed });
    await admin.save();

    res.json({ status: "success", message: "Admin created successfully" });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(403).json({
        status: "error",
        message: "Admin already exists. Only one admin is allowed.",
      });
    }
    console.error("Admin signup error:", err);
    res.status(500).json({ status: "error", message: "Server error during admin signup" });
  }
});

// Admin Signin
app.post("/admin/signin", async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await adminModel.findOne({ email });
    
    if (!admin) {
      return res.json({ status: "error", message: "Invalid email id" });
    }

    const isMatch = await Bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.json({ status: "error", message: "Incorrect password" });
    }

    const token = Jwt.sign(
      { id: admin._id, email: admin.email, role: "admin" },
      process.env.JWT_SECRET || "your_jwt_secret_key",
      { expiresIn: "1d" }
    );

    res.json({
      status: "success",
      token,
      role: "admin",
      adminId: admin._id,
      name: admin.name,
      email: admin.email,
    });
  } catch (err) {
    console.error("Admin signin error:", err);
    res.status(500).json({ status: "error", message: "Server error" });
  }
});

// Signin
app.post("/signin", async (req, res) => {
    try {
        const { email, password, role } = req.body;
        if (!email || !password || !role) {
            return res.status(400).json({ status: "error", message: "Missing email, password or role" });
        }

        const Model = role === "driver" ? driverModel : userModel;
        const user = await Model.findOne({ email });

        if (!user) {
            return res.json({ status: "Invalid email id" });
        }

        const isMatch = Bcrypt.compareSync(password, user.password);
        if (!isMatch) {
            return res.json({ status: "Incorrect password" });
        }

        const token = Jwt.sign(
            { email: user.email, id: user._id, role: role },
            "your_jwt_secret_key",
            { expiresIn: "1d" }
        );

        const response = {
            status: "success",
            token: token,
            role: role,
            name: user.name
        };

        if (role === "driver") {
            response.driverId = user._id;
        } else {
            response.userId = user._id;
        }

        res.json(response);
    } catch (error) {
        console.error("Signin error:", error);
        res.status(500).json({ status: "error", message: "Server error during signin" });
    }
})

// Signup
app.post("/signup", upload.single("licensePhoto"), async (req, res) => {
    try {
        const { email, password, role, ...rest } = req.body;
        
        if (!email || !password || !role) {
            return res.status(400).json({ status: "error", message: "Missing required fields" });
        }

        const Model = role === "driver" ? driverModel : userModel;
        const existingUser = await Model.findOne({ email });
        
        if (existingUser) {
            return res.json({ status: "email id already exists" });
        }

        const hashedPassword = Bcrypt.hashSync(password, 10);
        const newEntry = new Model({
            ...rest,
            email,
            password: hashedPassword
        });

        // Add license photo if uploaded (for drivers)
        if (req.file && role === "driver") {
            newEntry.licensePhoto = req.file.filename;
        }

        await newEntry.save();
        res.json({ status: "success", message: `${role} registered successfully` });
    } catch (error) {
        console.error("Signup error:", error);
        res.status(500).json({ status: "error", message: "Server error during signup" });
    }
})

app.listen(3030, () => {
    console.log("server is running on port 3030")
})