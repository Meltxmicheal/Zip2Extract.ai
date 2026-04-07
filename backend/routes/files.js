const express = require('express');
const router = express.Router();
const { uploadZip, upload, getProjects, getProject, deleteProject, getFileContent, searchInProject } = require('../controllers/fileController');
const { protect } = require('../middleware/auth');
const { uploadLimiter } = require('../middleware/rateLimiter');

router.post('/upload', protect, uploadLimiter, upload.single('file'), uploadZip);
router.get('/projects', protect, getProjects);
router.get('/projects/:id', protect, getProject);
router.delete('/projects/:id', protect, deleteProject);
router.get('/projects/:id/file', protect, getFileContent);
router.post('/projects/:id/search', protect, searchInProject);

module.exports = router;
