const jwt = require("jsonwebtoken");

const adminAuth = (req, res, next) => {
  console.log("Received token:", req.headers["authorization"]);

  try {
    const token = req.headers["authorization"];
    if (!token) {
      return res.status(401).json({ status: "error", message: "No token provided" });
    }

    const actualToken = token.split(" ")[1];

    jwt.verify(actualToken, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(403).json({ status: "error", message: "Invalid token" });
      }

      console.log("Decoded token:", decoded);

      if (decoded.role !== "admin") {
        return res.status(403).json({ status: "error", message: "Only admin can perform this action" });
      }

      req.admin = decoded;
      next();
    });

  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
};

module.exports = adminAuth;
