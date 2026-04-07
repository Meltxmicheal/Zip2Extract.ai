const crypto = require("crypto");
const Razorpay = require("razorpay");
const User = require("../models/User");
const emailService = require("../services/emailService");
const logger = require("../utils/logger");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const PLANS = {
  basic: {
    name: "Basic",
    amount: 29900,   // ₹299 in paise
    currency: "INR",
    durationDays: 30,
    uploadLimitBytes: 524288000,
  },
  pro: {
    name: "Pro",
    amount: 79900,   // ₹799
    currency: "INR",
    durationDays: 30,
    uploadLimitBytes: 2147483648,
  },
  premium: {
    name: "Premium",
    amount: 149900,  // ₹1499
    currency: "INR",
    durationDays: 30,
    uploadLimitBytes: Infinity,
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/create-order
// ─────────────────────────────────────────────────────────────────────────────
exports.createOrder = async (req, res) => {
  try {
    const { plan } = req.body;

    if (!PLANS[plan]) {
      return res.status(400).json({ error: "Invalid plan selected." });
    }

    const planConfig = PLANS[plan];
    const order = await razorpay.orders.create({
      amount: planConfig.amount,
      currency: planConfig.currency,
      receipt: `receipt_${req.user.id}_${Date.now()}`,
      notes: {
        userId: req.user.id.toString(),
        plan,
      },
    });

    res.json({
      orderId: order.id,
      amount: planConfig.amount,
      currency: planConfig.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      plan,
      planName: planConfig.name,
    });
    console.log("USER:",req.user);
    console.log("PLAN:",plan);
    console.log("KEY:",process.env.RAZORPAY_KEY_ID);

  } catch (err) {
    logger.error("createOrder:", err);
    res.status(500).json({ error: "Failed to create payment order." });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/verify
// ─────────────────────────────────────────────────────────────────────────────
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } =
      req.body;

    // ── Verify signature ─────────────────────────────────────────────────────
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: "Payment verification failed. Invalid signature." });
    }

    const planConfig = PLANS[plan];
    const expiryDate = new Date(
      Date.now() + planConfig.durationDays * 24 * 60 * 60 * 1000
    );

    // ── Update user ───────────────────────────────────────────────────────────
    const user = await User.findById(req.user.id);
    user.plan = plan;
    user.isPremium = true;
    user.subscriptionExpiry = expiryDate;
    user.uploadLimitBytes = planConfig.uploadLimitBytes === Infinity
      ? 9999999999999
      : planConfig.uploadLimitBytes;

    user.paymentHistory.push({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      amount: planConfig.amount / 100,
      currency: planConfig.currency,
      plan,
      status: "success",
    });

    await user.save();

    // ── Send confirmation email ───────────────────────────────────────────────
    emailService.sendPaymentSuccessEmail(user, {
      plan: planConfig.name,
      amount: planConfig.amount / 100,
      expiry: expiryDate,
    }).catch(logger.error);

    res.json({
      message: "Payment successful! Plan activated.",
      plan,
      expiresAt: expiryDate,
    });
  } catch (err) {
    logger.error("verifyPayment:", err);
    res.status(500).json({ error: "Payment verification failed." });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/payments/plans
// ─────────────────────────────────────────────────────────────────────────────
exports.getPlans = async (req, res) => {
  const plans = Object.entries(PLANS).map(([key, plan]) => ({
    id: key,
    name: plan.name,
    amount: plan.amount,
    currency: plan.currency,
    durationDays: plan.durationDays,
    uploadLimit: plan.uploadLimitBytes === Infinity
      ? "Unlimited"
      : `${Math.round(plan.uploadLimitBytes / 1048576)} MB`,
    features: getPlanFeatures(key),
  }));

  res.json({ plans });
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/payments/history
// ─────────────────────────────────────────────────────────────────────────────
exports.getPaymentHistory = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("paymentHistory");
    res.json({ payments: user.paymentHistory.reverse() });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch payment history." });
  }
};

function getPlanFeatures(plan) {
  const all = [
    "VS Code-like editor",
    "Syntax highlighting",
    "File tree viewer",
    "Code copy & download",
  ];
  const byPlan = {
    basic: [...all, "500MB upload limit", "AI code explanation", "Priority support"],
    pro: [...all, "2GB upload limit", "AI project summary", "Bug detection", "Save edited files", "Share projects"],
    premium: [...all, "Unlimited uploads", "All AI features", "Team collaboration", "Live preview", "Priority + dedicated support"],
  };
  return byPlan[plan] || all;
}
