const express = require('express');
const router = express.Router();
const { explainCode, summarizeProject } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.post('/explain', protect, explainCode);
router.post('/summarize', protect, summarizeProject);

module.exports = router;
