const express = require("express");
const path = require("path");
const paymentRoutes = require("./routes/payment.routes");

const app = express();

// Parse JSON request bodies
app.use(express.json());

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, "..", "public")));

// API routes
app.use("/api/payment", paymentRoutes);

module.exports = app;
