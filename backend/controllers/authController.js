const User = require('../models/User');
const OTP = require('../models/OTP');
const generateToken = require('../utils/generateToken');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

// Generate 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    logger.info('📝 Register request received:', JSON.stringify(req.body));
    
    const { name, email, password } = req.body;
    
    if (!email || !password) {
      logger.error('❌ Missing email or password');
      return res.status(400).json({ success: false, message: 'Email and password required' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      logger.error(`❌ Email already registered: ${email}`);
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const user = await User.create({ name, email, password, loginMethod: 'password' });
    logger.info(`✅ User created: ${user._id}`);

    try {
      await emailService.sendWelcomeEmail(email, name);
      logger.info(`Welcome email sent for register: ${email}`);
    } catch (emailErr) {
      logger.warn(`Email failed but signup OK for ${email}:`, emailErr.message || emailErr);
    }

    const token = generateToken(user._id);
    res.status(201).json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, plan: user.plan } });
  } catch (err) { 
    logger.error('❌ Register error:', {
      message: err.message,
      code: err.code,
      name: err.name,
      errors: err.errors ? Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message])) : null
    });
    next(err); 
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  const started = Date.now();
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required', error: 'Email and password required' });
    }

    logger.info(`Login attempt: ${email}`);

    const user = await User.findOne({ email }).select('+password');
    if (!user || !user.password) {
      logger.warn(`Login failed (no user or no password): ${email}`);
      return res.status(401).json({ success: false, message: 'Invalid credentials', error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      logger.warn(`Login failed (bad password): ${email}`);
      return res.status(401).json({ success: false, message: 'Invalid credentials', error: 'Invalid credentials' });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id);
    logger.info(`Login success: ${email} userId=${user._id} ${Date.now() - started}ms`);
    res.json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, plan: user.plan, isPremium: user.isPremium } });
  } catch (err) { next(err); }
};

// POST /api/auth/send-otp
exports.sendOTP = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    // Delete existing OTPs for this email
    await OTP.deleteMany({ email });

    const otp = generateOTP();
    await OTP.create({ email, otp, expiresAt: new Date(Date.now() + 5 * 60 * 1000) });

    try {
      await emailService.sendOTPEmail(email, otp);
      logger.info(`OTP email sent to ${email}`);
    } catch (emailErr) {
      logger.error(`OTP email failed for ${email}:`, emailErr.message || emailErr);
      await OTP.deleteMany({ email });
      return res.status(503).json({
        success: false,
        message: 'Could not send email. Try password login or try again later.',
        error: 'Email delivery failed'
      });
    }

    res.json({ success: true, message: 'OTP sent to your email' });
  } catch (err) { next(err); }
};

// POST /api/auth/verify-otp
exports.verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP required' });

    const otpRecord = await OTP.findOne({ email, otp });
    if (!otpRecord) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({ success: false, message: 'OTP expired' });
    }

    await OTP.deleteOne({ _id: otpRecord._id });

    // Find or create user
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ email, loginMethod: 'otp', isVerified: true });
      try {
        await emailService.sendWelcomeEmail(email, '');
        logger.info(`Welcome email sent after OTP verify: ${email}`);
      } catch (emailErr) {
        logger.warn(`Welcome email failed after OTP verify (user OK): ${email}`, emailErr.message || emailErr);
      }
    } else {
      user.lastLogin = new Date();
      user.isVerified = true;
      await user.save();
    }

    const token = generateToken(user._id);
    res.json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, plan: user.plan, isPremium: user.isPremium } });
  } catch (err) { next(err); }
};

// GET /api/auth/me
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

// PUT /api/auth/update-profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { name }, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

// PUT /api/auth/change-password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (user.password) {
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) return res.status(400).json({ success: false, message: 'Current password incorrect' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) { next(err); }
};
