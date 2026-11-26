const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/payment.controller");

// Health check
router.get("/", paymentController.healthCheck);

// Create Razorpay order
router.post("/create-order", paymentController.createOrder);

// Verify Razorpay payment signature
router.post("/verify", paymentController.verifyPayment);

module.exports = router;
