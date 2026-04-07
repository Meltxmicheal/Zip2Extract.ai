const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return res.status(401).json({ success: false, message: 'Not authorized' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ success: false, message: 'User not found' });
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};

exports.adminOnly = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) return res.status(403).json({ success: false, message: 'Admin access required' });
  next();
};

exports.checkPlan = (minPlan) => {
  const planOrder = ['free', 'basic', 'pro', 'premium'];
  return (req, res, next) => {
    const userPlanIndex = planOrder.indexOf(req.user.plan);
    const requiredIndex = planOrder.indexOf(minPlan);
    if (userPlanIndex < requiredIndex) {
      return res.status(403).json({
        success: false,
        message: `This feature requires ${minPlan} plan or higher`,
        requiresUpgrade: true,
        currentPlan: req.user.plan,
        requiredPlan: minPlan
      });
    }
    next();
  };
};
