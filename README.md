# Razorpay Payment Integration

A minimal, beginner-friendly Razorpay payment integration backend built with Node.js, Express.js, and the Razorpay Node.js SDK (CommonJS). It supports order creation, payment checkout, and backend signature verification.

## Technologies Used

- Node.js
- Express.js
- Razorpay Node.js SDK
- JavaScript (CommonJS / `require`)
- dotenv
- Node.js built-in `crypto` module
- HTML/CSS/JavaScript (checkout page)

## Project Folder Structure

```
razorpay-payment/
├── src/
│   ├── config/razorpay.js      # Razorpay SDK instance
│   ├── controllers/payment.controller.js  # Route handlers
│   ├── routes/payment.routes.js           # API routes
│   ├── app.js                    # Express app setup
│   └── server.js                 # Entry point
├── public/
│   └── index.html                # Minimal checkout page
├── .env                          # Environment variables (create from .env.example)
├── .env.example                  # Example environment variables
├── .gitignore                    # Git ignore rules
├── package.json                  # Dependencies and scripts
└── README.md                     # Project documentation
```

## Installation

1. Clone or download this project.
2. Install dependencies:

```bash
npm install
```

3. Copy `.env.example` to `.env` and add your Razorpay test credentials:

```bash
cp .env.example .env
```

Then edit `.env` with your actual Razorpay test key ID and key secret:

```env
PORT=5000
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
```

## Razorpay Test Mode Setup

1. Sign up at [https://dashboard.razorpay.com/](https://dashboard.razorpay.com/).
2. Go to **Settings > API Keys** in the Razorpay Dashboard.
3. Make sure **Test Mode** is enabled (toggle at the top of the dashboard).
4. Copy the **Key ID** and **Key Secret** from Test Mode.
5. Paste them into your `.env` file.
6. Never share your Key Secret or commit it to version control.

## How to Run

Start the development server:

```bash
npm run dev
```

The server will run at `http://localhost:5001`.

Open the checkout page in your browser:

```
http://localhost:5001/public/index.html
```

> Note: `public/index.html` is a static file. Open it directly in your browser (file://) or serve it with a static file server. The frontend calls `http://localhost:5001/api/payment/...` so the backend must be running.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/payment` | Backend health check |
| POST | `/api/payment/create-order` | Create a Razorpay order |
| POST | `/api/payment/verify` | Verify payment signature |

### POST /api/payment/create-order

Request body:

```json
{
  "amount": 100
}
```

Success response:

```json
{
  "success": true,
  "message": "Order created successfully",
  "orderId": "order_XXXXXXXXXXXXXX",
  "amount": 10000,
  "currency": "INR",
  "keyId": "rzp_test_XXXXXXXXXXXXXX"
}
```

### POST /api/payment/verify

Request body:

```json
{
  "razorpay_order_id": "order_XXXXXXXXXXXXXX",
  "razorpay_payment_id": "pay_XXXXXXXXXXXXXX",
  "razorpay_signature": "abc123..."
}
```

Success response (valid signature):

```json
{
  "success": true,
  "message": "Payment signature verified successfully",
  "paymentId": "pay_XXXXXXXXXXXXXX",
  "orderId": "order_XXXXXXXXXXXXXX"
}
```

Error response (invalid signature):

```json
{
  "success": false,
  "message": "Invalid payment signature"
}
```

## Postman Testing Examples

### 1. Health Check

- Method: `GET`
- URL: `http://localhost:5001/api/payment`

### 2. Create Order

- Method: `POST`
- URL: `http://localhost:5001/api/payment/create-order`
- Body (raw JSON):

```json
{
  "amount": 500
}
```

### 3. Valid Signature Verification

- Method: `POST`
- URL: `http://localhost:5001/api/payment/verify`
- Body (raw JSON):

```json
{
  "razorpay_order_id": "order_XXXXXXXXXXXXXX",
  "razorpay_payment_id": "pay_XXXXXXXXXXXXXX",
  "razorpay_signature": "actual_signature_from_razorpay"
}
```

### 4. Invalid Signature Verification

- Method: `POST`
- URL: `http://localhost:5001/api/payment/verify`
- Body (raw JSON):

```json
{
  "razorpay_order_id": "order_XXXXXXXXXXXXXX",
  "razorpay_payment_id": "pay_XXXXXXXXXXXXXX",
  "razorpay_signature": "invalid_signature"
}
```

Expected: `400` with `success: false` and `message: "Invalid payment signature"`.

### 5. Missing Fields

- Method: `POST`
- URL: `http://localhost:5001/api/payment/verify`
- Body (raw JSON):

```json
{
  "razorpay_order_id": "order_XXXXXXXXXXXXXX"
}
```

Expected: `400` with "Missing required fields".

### 6. Invalid Amount

- Method: `POST`
- URL: `http://localhost:5001/api/payment/create-order`
- Body (raw JSON):

```json
{
  "amount": -100
}
```

Expected: `400` with "Amount must be a positive number".

## Payment Testing Procedure

1. Start the backend: `npm run dev`.
2. Open `public/index.html` in a browser.
3. Enter an amount (e.g., `100`) and click **Pay Now**.
4. The page calls `create-order` to create a Razorpay order.
5. Razorpay Checkout opens in test mode.
6. Use Razorpay test card details to complete payment:
   - Card Number: `4111 1111 1111 1111`
   - Expiry: any future date
   - CVV: `123`
   - OTP: `123456` (if prompted)
7. On success, the `handler` callback sends the payment details to `/api/payment/verify`.
8. The backend verifies the HMAC SHA256 signature and returns success or failure.

## Signature Verification Explanation

Razorpay signs each payment with an HMAC SHA256 signature. To verify:

1. Concatenate `razorpay_order_id` + `"|"` + `razorpay_payment_id`.
2. Generate an HMAC SHA256 hash using your **Razorpay Key Secret** as the key.
3. Compare the generated signature with the `razorpay_signature` sent by Razorpay using `crypto.timingSafeEqual()` (a constant-time comparison to prevent timing attacks).
4. If they match, the payment is authentic and was sent by Razorpay.

The Key Secret never leaves the backend, so the frontend cannot forge a valid signature. Always verify on the backend and never trust client-side payment success alone.

## Security

- Razorpay Key Secret is stored only in `.env` and never sent to the frontend.
- Only the Key ID is exposed to the frontend (required to initialize checkout).
- Signatures are verified on the backend using constant-time comparison.
- Request data is validated before processing.
