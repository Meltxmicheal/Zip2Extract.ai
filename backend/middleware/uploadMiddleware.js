const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

const fileFilter = (req, file, cb) => {
  logger.info(`📁 File upload attempt: ${file.originalname} (${file.mimetype})`);
  if (!file.originalname.match(/\.zip$/i)) {
    logger.warn(`❌ Rejected non-ZIP file: ${file.originalname}`);
    return cb(new Error('Only ZIP files are allowed'), false);
  }
  logger.info(`✅ ZIP file accepted: ${file.originalname}`);
  cb(null, true);
};

/**
 * Cloudinary Upload Middleware
 * Uploads files directly to Cloudinary cloud storage
 */
const uploadToCloudinary = multer({
  storage: new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      resource_type: 'raw', // 🔥 IMPORTANT: Use 'raw' for non-image/video files like ZIP
      folder: `zip-uploads/${uuidv4()}`, // Organize by upload session
      unique_filename: true,
      overwrite: false
    }
  }),
  fileFilter,
  limits: { fileSize: 2.5 * 1024 * 1024 * 1024 } // 2.5GB max
});

/**
 * Local Fallback Upload Middleware (if Cloudinary not configured)
 */
const fs = require('fs');
const path = require('path');

const uploadLocal = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(process.env.UPLOAD_PATH || './uploads', 'temp');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    }
  }),
  fileFilter,
  limits: { fileSize: 2.5 * 1024 * 1024 * 1024 }
});

// Choose upload middleware based on Cloudinary configuration
const upload = process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY
  ? uploadToCloudinary
  : uploadLocal;

module.exports = { upload, uploadToCloudinary, uploadLocal };
