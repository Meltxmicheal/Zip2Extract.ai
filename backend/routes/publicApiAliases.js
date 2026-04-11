const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const { authLimiter } = require('../middleware/rateLimiter');

/** POST /api/signup and POST /api/login — same handlers as /api/auth/register and /api/auth/login */
router.post('/signup', authLimiter, register);
router.post('/login', authLimiter, login);

module.exports = router;
