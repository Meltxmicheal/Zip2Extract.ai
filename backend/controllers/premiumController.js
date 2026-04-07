const Razorpay = require('razorpay');
const crypto = require('crypto');
const User = require('../models/User');
const emailService = require('../services/emailService');
const PLANS = require('../config/plans');

// POST /api/premium/create-order
exports.createOrder = async (req, res, next) => {
  try {
    const { plan } = req.body;

    // Validate plan
    if (!PLANS[plan] || plan === 'free') {
      return res.status(400).json({
        success: false,
        message: 'Invalid plan'
      });
    }

    // Check Razorpay keys
    if (
      !process.env.RAZORPAY_KEY_ID ||
      !process.env.RAZORPAY_KEY_SECRET ||
      process.env.RAZORPAY_KEY_ID === 'rzp_test_xxxxx'
    ) {
      return res.status(503).json({
        success: false,
        message: 'Payment gateway not configured. Add Razorpay keys to .env'
      });
    }

    // Initialize Razorpay instance (inside function)
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    const planConfig = PLANS[plan];

    // Create order with Razorpay-compliant receipt (max 40 chars)
    const receipt = `ord_${req.user._id.toString().slice(-8)}_${Date.now().toString().slice(-8)}`;

    const order = await razorpay.orders.create({
      amount: planConfig.price * 100, // convert ₹ to paise
      currency: 'INR',
      receipt,
      notes: {
        userId: req.user._id.toString(),
        plan
      }
    });

    return res.json({
      success: true,
      order,
      key: process.env.RAZORPAY_KEY_ID,
      amount: planConfig.price,
      plan: planConfig.name
    });
    

  } catch (err) {
    console.error('Create Order Error:', err);
    next(err);
  }
};

// POST /api/premium/verify-payment
exports.verifyPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      plan
    } = req.body;

    // Generate expected signature
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    // Verify signature
    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed'
      });
    }

    // Activate subscription (30 days)
    const expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        plan,
        isPremium: plan !== 'free',
        subscriptionExpiry: expiryDate,
        $push: {
          paymentHistory: {
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
            amount: PLANS[plan].price,
            plan,
            status: 'success'
          }
        }
      },
      { new: true }
    );

    // Send email (non-blocking)
    await emailService
      .sendPaymentSuccessEmail(user.email, user.name, plan, PLANS[plan].price)
      .catch(() => {});

    return res.json({
      success: true,
      message: 'Subscription activated!',
      plan,
      expiresAt: expiryDate
    });

  } catch (err) {
    console.error('Verify Payment Error:', err);
    next(err);
  }
};

// GET /api/premium/plans
exports.getPlans = async (req, res) => {
  const plansArray = Object.entries(PLANS).map(([key, val]) => ({
    id: key,
    ...val
  }));

  res.json({
    success: true,
    plans: plansArray
  });
};