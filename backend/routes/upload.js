const express = require('express');
const router = express.Router();
const { upload } = require('../middleware/uploadMiddleware');
const { uploadZip, getUploadStatus, getUploads, deleteUpload } = require('../controllers/uploadController');
const { protect } = require('../middleware/auth');
const { uploadLimiter } = require('../middleware/rateLimiter');

// POST /api/upload - Upload ZIP file (async to S3)
router.post('/', protect, uploadLimiter, upload.single('file'), uploadZip);

// GET /api/upload-status/:uploadId - Check upload processing status
router.get('/status/:uploadId', protect, getUploadStatus);

// GET /api/uploads - Get upload history
router.get('/', protect, getUploads);

// DELETE /api/uploads/:uploadId - Delete upload record
router.delete('/:uploadId', protect, deleteUpload);

module.exports = router;
