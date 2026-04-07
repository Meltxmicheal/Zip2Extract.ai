const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Project = require('../models/Project');
const User = require('../models/User');
const fileService = require('../services/fileService');
const cloudinary = require('../config/cloudinary');
const logger = require('../utils/logger');
const PLANS = require('../config/plans');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(process.env.UPLOAD_PATH || './uploads', 'temp');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (!file.originalname.match(/\.zip$/i)) {
    return cb(new Error('Only ZIP files are allowed'), false);
  }
  cb(null, true);
};

exports.upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2.5 * 1024 * 1024 * 1024 } // 2.5GB max at middleware level
});

// POST /api/files/upload
exports.uploadZip = async (req, res, next) => {
  const tempFilePath = req.file ? req.file.path : null;
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const user = req.user;
    const planConfig = PLANS[user.plan] || PLANS.free;

    // Reset monthly counters if we're in a new month, and persist to DB
    const now = new Date();
    const lastReset = user.lastResetDate;
    if (!lastReset || now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
      await User.findByIdAndUpdate(user._id, {
        uploadsThisMonth: 0,
        aiRequestsThisMonth: 0,
        lastResetDate: now,
      });
      user.uploadsThisMonth = 0;
      user.aiRequestsThisMonth = 0;
    }

    // Check file size limit
    if (req.file.size > planConfig.maxFileSize) {
      fs.unlinkSync(tempFilePath);
      return res.status(403).json({
        success: false,
        message: `File size exceeds your plan limit (${planConfig.name}: ${Math.round(planConfig.maxFileSize / 1024 / 1024)}MB)`,
        requiresUpgrade: true
      });
    }

    // Check monthly upload limit
    if (planConfig.maxUploads !== Infinity && user.uploadsThisMonth >= planConfig.maxUploads) {
      fs.unlinkSync(tempFilePath);
      return res.status(403).json({
        success: false,
        message: 'Monthly upload limit reached. Please upgrade your plan.',
        requiresUpgrade: true
      });
    }

    // Create project record
    const expiryDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days from now
    const project = await Project.create({
      userId: user._id,
      name: req.body.name || req.file.originalname.replace('.zip', ''),
      originalFileName: req.file.originalname,
      status: 'processing',
      uploadedAt: new Date(),
      expiryDate
    });

    // Extract ZIP
    const { fileTree, totalFiles, totalSize, extractedPath } = await fileService.extractZip(req.file.path, user._id.toString());
    
    // Clean up temp file
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }

    // Save project with fileTree
    project.fileTree = fileTree;
    project.totalFiles = totalFiles;
    project.totalSize = totalSize;
    project.extractedPath = extractedPath;
    project.status = 'ready';
    
    await project.save();

    // Update user stats and record upload history
    await User.findByIdAndUpdate(user._id, {
      $inc: { uploadsThisMonth: 1 },
      $push: {
        uploadHistory: {
          filename: req.file.originalname,
          uploadedAt: new Date(),
          expiryDate
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'ZIP extracted successfully',
      project: { id: project._id, name: project.name, totalFiles, totalSize, status: project.status }
    });
  } catch (err) {
    console.error('Upload Error:', err);
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (e) {
        console.error('Failed to clean up temp file:', e);
      }
    }
    next(err);
  }
};

// GET /api/files/projects
exports.getProjects = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const projects = await Project.find({ userId: req.user._id })
      .select('-fileTree')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Project.countDocuments({ userId: req.user._id });
    res.json({ success: true, projects, total, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
};

// GET /api/files/projects/:id
exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    res.json({ success: true, project });
  } catch (err) { next(err); }
};

// DELETE /api/files/projects/:id
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    // Delete from Cloudinary if URL exists
    if (project.cloudinaryFileUrl) {
      try {
        // Extract public_id from Cloudinary URL
        // URL format: https://res.cloudinary.com/[cloud]/raw/upload/v[version]/[public_id]
        const urlParts = project.cloudinaryFileUrl.split('/');
        const publicIdWithExt = urlParts[urlParts.length - 1];
        const publicId = publicIdWithExt.split('.')[0]; // Remove extension

        await cloudinary.api.delete_resources([publicId], {
          type: 'upload',
          resource_type: 'raw'
        });
        logger.info(`☁️  Deleted from Cloudinary: ${publicId}`);
      } catch (cloudErr) {
        logger.warn(`⚠️  Failed to delete from Cloudinary: ${project.cloudinaryFileUrl}`, cloudErr.message);
        // Continue with delete even if Cloudinary delete fails
      }
    }

    // Delete extracted files from disk
    if (project.extractedPath) {
      try {
        fileService.deleteProjectFiles(project.extractedPath);
        logger.info(`💾 Deleted extracted files: ${project.extractedPath}`);
      } catch (diskErr) {
        logger.warn(`⚠️  Failed to delete extracted files: ${project.extractedPath}`, diskErr.message);
        // Continue with delete even if disk delete fails
      }
    }

    // Delete from MongoDB
    await Project.deleteOne({ _id: project._id });
    logger.info(`🗑️  Deleted project: ${project.name} (ID: ${project._id})`);

    res.json({ success: true, message: 'Project deleted successfully' });
  } catch (err) { 
    logger.error(`❌ Error deleting project ${req.params.id}:`, err.message);
    next(err); 
  }
};

// GET /api/files/projects/:id/file?path=src/index.js
exports.getFileContent = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const filePath = req.query.path;
    if (!filePath) return res.status(400).json({ success: false, message: 'File path required' });

    const content = fileService.getFileContent(project.extractedPath, filePath);
    res.json({ success: true, content });
  } catch (err) { next(err); }
};

// POST /api/files/projects/:id/search
exports.searchInProject = async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, userId: req.user._id });
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const { query } = req.body;
    if (!query) return res.status(400).json({ success: false, message: 'Search query required' });

    const results = searchInTree(project.fileTree, query.toLowerCase());
    res.json({ success: true, results });
  } catch (err) { next(err); }
};

const searchInTree = (node, query, results = []) => {
  if (!node) return results;
  if (node.type === 'file') {
    if (node.name.toLowerCase().includes(query)) {
      results.push({ type: 'filename', path: node.path, name: node.name });
    }
    if (node.content && node.content.toLowerCase().includes(query)) {
      const lines = node.content.split('\n');
      const matches = lines
        .map((line, idx) => ({ line: idx + 1, text: line.trim() }))
        .filter(l => l.text.toLowerCase().includes(query))
        .slice(0, 5);
      if (matches.length > 0) results.push({ type: 'content', path: node.path, name: node.name, matches });
    }
  }
  if (node.children) node.children.forEach(child => searchInTree(child, query, results));
  return results;
};
