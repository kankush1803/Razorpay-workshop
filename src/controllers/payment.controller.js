const crypto = require("crypto");
const razorpay = require("../config/razorpay");

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;

// Health check endpoint
exports.healthCheck = (req, res) => {
  res.status(200).json({
    success: true,
    message: "Razorpay payment backend is running",
  });
};

// Create a Razorpay order
exports.createOrder = async (req, res) => {
  try {
    const { amount } = req.body;

    // Validate amount: must be present and a positive number
    if (amount === undefined || amount === null || amount === "") {
      return res.status(400).json({
        success: false,
        message: "Amount is required",
      });
    }

    const amountInNumber = Number(amount);

    if (isNaN(amountInNumber) || amountInNumber <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a positive number",
      });
    }

    // Convert INR to paise (Razorpay expects amount in smallest currency unit)
    const amountInPaise = Math.round(amountInNumber * 100);

    const options = {
      amount: amountInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    res.status(200).json({
      success: true,
      message: "Order created successfully",
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Error creating Razorpay order:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
};

// Verify Razorpay payment signature
exports.verifyPayment = (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    // Validate required fields
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature",
      });
    }

    // Generate expected signature: HMAC SHA256 of "order_id|payment_id" using key secret
    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    // Compare signatures using timing-safe comparison.
    // timingSafeEqual requires both buffers to have the same byte length,
    // so reject different-length signatures up front without leaking info.
    const expectedBuf = Buffer.from(expectedSignature);
    const receivedBuf = Buffer.from(razorpay_signature);

    let isValid = false;
    if (expectedBuf.length === receivedBuf.length) {
      isValid = crypto.timingSafeEqual(expectedBuf, receivedBuf);
    }

    if (isValid) {
      return res.status(200).json({
        success: true,
        message: "Payment signature verified successfully",
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
      });
    }

    return res.status(400).json({
      success: false,
      message: "Invalid payment signature",
    });
  } catch (error) {
    console.error("Error verifying payment signature:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to verify payment signature",
      error: error.message,
    });
  }
};
