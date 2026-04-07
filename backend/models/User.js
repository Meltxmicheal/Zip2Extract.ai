const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const paymentHistorySchema = new mongoose.Schema({
  razorpayOrderId: String,
  razorpayPaymentId: String,
  amount: Number,
  plan: String,
  status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const uploadHistorySchema = new mongoose.Schema({
  filename: String,
  uploadedAt: { type: Date, default: Date.now },
  expiryDate: Date
});

const cloudUploadSchema = new mongoose.Schema({
  filename: String,
  originalFilename: String,
  fileUrl: String,
  status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },
  result: {
    projectId: mongoose.Schema.Types.ObjectId,
    totalFiles: Number,
    totalSize: Number,
    completedAt: Date
  },
  error: String,
  createdAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  email: {
    type: String, required: true, unique: true, lowercase: true, trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: { type: String, minlength: 6, select: false },
  name: { type: String, trim: true, maxlength: 50 },
  avatar: String,
  isVerified: { type: Boolean, default: false },
  isAdmin: { type: Boolean, default: false },
  plan: { type: String, enum: ['free', 'basic', 'pro', 'premium'], default: 'free' },
  isPremium: { type: Boolean, default: false },
  subscriptionExpiry: Date,
  uploadsThisMonth: { type: Number, default: 0 },
  aiRequestsThisMonth: { type: Number, default: 0 },
  lastResetDate: { type: Date, default: Date.now },
  paymentHistory: [paymentHistorySchema],
  uploadHistory: [uploadHistorySchema],
  uploads: [cloudUploadSchema],
  loginMethod: { type: String, enum: ['password', 'otp', 'google', 'github'], default: 'password' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  lastLogin: Date
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function(next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Check if subscription is active
userSchema.methods.isSubscriptionActive = function() {
  if (this.plan === 'free') return true;
  return this.subscriptionExpiry && new Date() < this.subscriptionExpiry;
};

// Reset monthly counters
userSchema.methods.resetMonthlyCounters = function() {
  const now = new Date();
  const lastReset = this.lastResetDate;
  if (!lastReset || now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
    this.uploadsThisMonth = 0;
    this.aiRequestsThisMonth = 0;
    this.lastResetDate = now;
  }
};

module.exports = mongoose.model('User', userSchema);
