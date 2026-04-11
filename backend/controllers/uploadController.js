const User = require('../models/User');
const { processZipFile } = require('../services/zipProcessor');
const logger = require('../utils/logger');

// POST /api/upload - Upload ZIP file to Cloudinary (async)
exports.uploadZip = async (req, res, next) => {
  try {
    logger.info(`📋 Upload request received from user: ${req.user._id}`);
    
    if (!req.file) {
      logger.error('❌ No file in request');
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    logger.info(`📄 File object:`, JSON.stringify({
      filename: req.file.filename || 'N/A',
      originalname: req.file.originalname,
      path: req.file.path || 'N/A',
      size: req.file.size,
      mimetype: req.file.mimetype
    }));

    const user = req.user;

    // Cloudinary: req.file.path is HTTPS URL. Local disk: req.file.path is absolute filesystem path.
    let fileUrl = '';
    let fileName = '';

    if (req.file.path && /^https?:\/\//i.test(req.file.path)) {
      fileUrl = req.file.path;
      fileName = req.file.filename || req.file.originalname;
      logger.info(`☁️  Using Cloudinary URL: ${fileUrl}`);
    } else if (req.file.path) {
      fileUrl = req.file.path;
      fileName = req.file.filename || req.file.originalname;
      logger.info(`💾 Using local file path for processing: ${fileUrl}`);
    } else {
      fileUrl = `/uploads/${req.file.filename}`;
      fileName = req.file.filename;
      logger.info(`💾 Using relative upload path: ${fileUrl}`);
    }

    // Create upload record with "processing" status
    const uploadRecord = {
      filename: fileName,
      originalFilename: req.file.originalname,
      fileUrl,
      status: 'processing'
    };

    // Save to user's uploads
    await User.findByIdAndUpdate(
      user._id,
      { $push: { uploads: uploadRecord } },
      { new: true }
    );

    // Get the newly created upload ID
    const updatedUser = await User.findById(user._id);
    const newUpload = updatedUser.uploads[updatedUser.uploads.length - 1];

    logger.info(`📤 Upload started: ${req.file.originalname} (ID: ${newUpload._id})`);

    // Return immediately with upload ID
    res.status(202).json({
      success: true,
      message: 'Upload started. Processing in background...',
      uploadId: newUpload._id,
      status: 'processing'
    });

    // Process ZIP in background (don't await)
    setImmediate(async () => {
      const result = await processZipFile({
        _id: newUpload._id,
        userId: user._id,
        filename: fileName,
        fileUrl,
        originalFilename: req.file.originalname
      });
      logger.info(`Processing result:`, result);
    });

  } catch (err) {
    logger.error('❌ Upload error:', err.message, err.stack);
    next(err);
  }
};

// GET /api/upload-status/:uploadId - Check processing status
exports.getUploadStatus = async (req, res, next) => {
  try {
    const { uploadId } = req.params;
    const user = req.user;

    logger.info(`📊 Status check for upload: ${uploadId}, user: ${user?._id}`);

    if (!user) {
      logger.error('❌ User not found in request');
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (!user.uploads) {
      logger.error('❌ User uploads array is undefined');
      return res.status(500).json({ success: false, message: 'User uploads not found' });
    }

    // Find the upload in user's uploads array
    const upload = user.uploads.find(u => u._id.toString() === uploadId);

    if (!upload) {
      logger.warn(`⚠️  Upload not found: ${uploadId}`);
      return res.status(404).json({ success: false, message: 'Upload not found' });
    }

    logger.info(`✅ Upload status: ${upload.status}`);
    res.json({
      success: true,
      uploadId,
      status: upload.status,
      result: upload.result || null,
      error: upload.error || null,
      createdAt: upload.createdAt
    });

  } catch (err) {
    logger.error('❌ Status check error:', {
      message: err.message,
      code: err.code,
      uploadId: req.params.uploadId,
      userId: req.user?._id
    });
    next(err);
  }
};

// GET /api/uploads - Get upload history
exports.getUploads = async (req, res, next) => {
  try {
    const user = req.user;
    const { limit = 20, page = 1 } = req.query;

    logger.info(`📋 Fetching uploads for user: ${user._id}, page: ${page}, limit: ${limit}`);

    if (!user.uploads) {
      logger.error('❌ User uploads array is undefined');
      return res.json({ success: true, uploads: [], total: 0, page, limit });
    }

    const uploads = user.uploads
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice((page - 1) * limit, page * limit);

    logger.info(`✅ Returning ${uploads.length} uploads out of ${user.uploads.length} total`);

    res.json({
      success: true,
      uploads,
      total: user.uploads.length,
      page,
      limit
    });

  } catch (err) {
    logger.error('❌ Get uploads error:', {
      message: err.message,
      code: err.code,
      userId: req.user?._id
    });
    next(err);
  }
};

// DELETE /api/uploads/:uploadId - Delete upload record
exports.deleteUpload = async (req, res, next) => {
  try {
    const { uploadId } = req.params;
    const user = req.user;

    await User.findByIdAndUpdate(
      user._id,
      { $pull: { uploads: { _id: uploadId } } },
      { new: true }
    );

    res.json({ success: true, message: 'Upload deleted' });

  } catch (err) {
    logger.error('Delete upload error:', err);
    next(err);
  }
};
