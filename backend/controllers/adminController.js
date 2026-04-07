const User = require('../models/User');
const Project = require('../models/Project');

exports.getDashboard = async (req, res, next) => {
  try {
    const [totalUsers, premiumUsers, totalProjects] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isPremium: true }),
      Project.countDocuments()
    ]);

    const planBreakdown = await User.aggregate([
      { $group: { _id: '$plan', count: { $sum: 1 } } }
    ]);

    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(10).select('name email plan createdAt');
    const revenueData = await User.aggregate([
      { $unwind: '$paymentHistory' },
      { $match: { 'paymentHistory.status': 'success' } },
      { $group: { _id: null, total: { $sum: '$paymentHistory.amount' } } }
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        premiumUsers,
        totalProjects,
        revenue: revenueData[0]?.total || 0,
        planBreakdown
      },
      recentUsers
    });
  } catch (err) { next(err); }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, plan, search } = req.query;
    const query = {};
    if (plan) query.plan = plan;
    if (search) query.$or = [{ email: { $regex: search, $options: 'i' } }, { name: { $regex: search, $options: 'i' } }];

    const users = await User.find(query).sort({ createdAt: -1 }).limit(limit * 1).skip((page - 1) * limit);
    const total = await User.countDocuments(query);
    res.json({ success: true, users, total });
  } catch (err) { next(err); }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { plan, isAdmin, isPremium } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { plan, isAdmin, isPremium }, { new: true });
    res.json({ success: true, user });
  } catch (err) { next(err); }
};
