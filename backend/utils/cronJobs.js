const cron = require('node-cron');
const User = require('../models/User');
const Project = require('../models/Project');
const cloudinary = require('../config/cloudinary');
const emailService = require('../services/emailService');
const logger = require('./logger');
const fs = require('fs');
const path = require('path');

exports.init = () => {
  // Run daily at midnight - check subscription expiry
  cron.schedule('0 0 * * *', async () => {
    logger.info('Running daily subscription check...');
    try {
      const now = new Date();
      const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

      // Find users expiring in 3 days
      const expiringUsers = await User.find({
        plan: { $ne: 'free' },
        subscriptionExpiry: { $gte: now, $lte: threeDaysLater }
      });

      for (const user of expiringUsers) {
        await emailService.sendSubscriptionReminder(user.email, user.name, user.subscriptionExpiry);
        logger.info(`Sent expiry reminder to ${user.email}`);
      }

      // Deactivate expired subscriptions
      const expiredCount = await User.updateMany(
        { plan: { $ne: 'free' }, subscriptionExpiry: { $lt: now } },
        { plan: 'free', isPremium: false }
      );
      if (expiredCount.modifiedCount > 0) {
        logger.info(`Deactivated ${expiredCount.modifiedCount} expired subscriptions`);
      }

      // Reset monthly counters
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      if (now.getDate() === 1) {
        await User.updateMany({}, { uploadsThisMonth: 0, aiRequestsThisMonth: 0, lastResetDate: now });
        logger.info('Monthly counters reset');
      }
    } catch (err) {
      logger.error('Cron job error:', err);
    }
  });

  // Run daily at 3 AM - clean up expired uploads and projects
  cron.schedule('0 3 * * *', async () => {
    logger.info('🧹 Running daily cleanup (uploads, projects, and Cloudinary files)...');
    try {
      const now = new Date();
      let totalUploadHistoryDeleted = 0;
      let totalProjectsDeleted = 0;
      let totalCloudinaryDeleted = 0;

      // ========================================
      // 1. Clean up expired UPLOADS from User.uploadHistory
      // ========================================
      const usersWithHistory = await User.find({ uploadHistory: { $exists: true, $ne: [] } });
      for (const user of usersWithHistory) {
        const initialCount = user.uploadHistory.length;

        // Remove expired uploads from history
        user.uploadHistory = user.uploadHistory.filter(item => {
          return new Date(item.expiryDate) > now;
        });

        const deletedCount = initialCount - user.uploadHistory.length;
        if (deletedCount > 0) {
          await user.save();
          logger.info(`🗑️  Removed ${deletedCount} expired uploads for user ${user.email}`);
          totalUploadHistoryDeleted += deletedCount;
        }
      }

      // ========================================
      // 2. Clean up expired PROJECTS (the main feature)
      // ========================================
      const expiredProjects = await Project.find({
        expiryDate: { $lte: now }
      });

      for (const project of expiredProjects) {
        try {
          // Delete from Cloudinary if URL exists
          if (project.cloudinaryFileUrl) {
            try {
              // Extract public_id from Cloudinary URL
              // URL format: https://res.cloudinary.com/[cloud]/raw/upload/v[version]/[public_id]
              const urlParts = project.cloudinaryFileUrl.split('/');
              const publicIdWithExt = urlParts[urlParts.length - 1];
              const publicId = publicIdWithExt.split('.')[0]; // Remove extension
              
              // Delete from Cloudinary
              await cloudinary.api.delete_resources([publicId], { 
                type: 'upload', 
                resource_type: 'raw' 
              });
              
              logger.info(`☁️  Deleted from Cloudinary: ${publicId}`);
              totalCloudinaryDeleted++;
            } catch (cloudErr) {
              logger.warn(`⚠️  Failed to delete from Cloudinary: ${project.cloudinaryFileUrl}`, cloudErr.message);
              // Continue with local cleanup even if Cloudinary delete fails
            }
          }

          // Delete extracted files from disk
          if (project.extractedPath && fs.existsSync(project.extractedPath)) {
            try {
              fs.rmSync(project.extractedPath, { recursive: true, force: true });
              logger.info(`💾 Deleted extracted files: ${project.extractedPath}`);
            } catch (diskErr) {
              logger.warn(`⚠️  Failed to delete extracted files: ${project.extractedPath}`, diskErr.message);
            }
          }

          // Delete from MongoDB
          await Project.findByIdAndDelete(project._id);
          logger.info(`🗑️  Deleted expired project: ${project.name} (ID: ${project._id})`);
          totalProjectsDeleted++;
        } catch (projErr) {
          logger.error(`❌ Error processing expired project ${project._id}:`, projErr.message);
        }
      }

      logger.info(
        `✅ Cleanup complete! Uploads: ${totalUploadHistoryDeleted}, Projects: ${totalProjectsDeleted}, Cloudinary: ${totalCloudinaryDeleted}`
      );
    } catch (err) {
      logger.error('🔥 Critical cleanup job error:', err.message);
    }
  });

  logger.info('Cron jobs initialized');
};
