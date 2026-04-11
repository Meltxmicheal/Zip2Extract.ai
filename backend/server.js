const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Create required directories BEFORE logger (logger writes to logs/)
['./logs', './uploads', './uploads/temp'].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const logger = require('./utils/logger');
const { errorHandler } = require('./middleware/errorHandler');
const cronJobs = require('./utils/cronJobs');

// Route imports
const authRoutes = require('./routes/auth');
const publicApiAliases = require('./routes/publicApiAliases');
const fileRoutes = require('./routes/files');
const uploadRoutes = require('./routes/upload');
const premiumRoutes = require('./routes/premium');
const adminRoutes = require('./routes/admin');
const aiRoutes = require('./routes/ai');
const { register, login } = require('./controllers/authController');
const { authLimiter } = require('./middleware/rateLimiter');

const app = express();

// Render (and similar hosts) terminate TLS and set X-Forwarded-For. Required so
// express-rate-limit and req.ip see the real client — see ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
app.set('trust proxy', 1);

// Create upload directory from env (supports absolute Windows paths)
const uploadDir = process.env.UPLOAD_PATH || './uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

let frontendOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);
if (!frontendOrigins.length) {
  frontendOrigins = ['http://localhost:3000'];
}

/** Same browser origin after normalizing host casing (Origin is usually lowercase anyway). */
function normalizeOrigin(origin) {
  try {
    const u = new URL(origin);
    const port = u.port ? `:${u.port}` : '';
    return `${u.protocol}//${u.hostname.toLowerCase()}${port}`;
  } catch {
    return origin.trim().replace(/\/$/, '');
  }
}

const allowedOriginsNorm = new Set(frontendOrigins.map(normalizeOrigin));
const allowVercelApp =
  String(process.env.CORS_ALLOW_VERCEL_APP || '').toLowerCase() === 'true' ||
  String(process.env.CORS_ALLOW_VERCEL_APP || '').toLowerCase() === '1';

const frontendUsesVercel = frontendOrigins.some((o) => {
  try {
    return new URL(normalizeOrigin(o)).hostname.toLowerCase().endsWith('.vercel.app');
  } catch {
    return false;
  }
});

/** When production URL is on Vercel, also allow any https://*.vercel.app (preview deploys). Opt out: CORS_STRICT_VERCEL=true */
const allowAutoVercelPreviews =
  frontendUsesVercel && String(process.env.CORS_STRICT_VERCEL || '').toLowerCase() !== 'true';

function isHttpsVercelAppOrigin(origin) {
  if (!origin.startsWith('https://')) return false;
  try {
    return new URL(origin).hostname.toLowerCase().endsWith('.vercel.app');
  } catch {
    return false;
  }
}

function isAllowedVercelAppOrigin(origin) {
  if (!allowVercelApp || !origin.startsWith('https://')) return false;
  return isHttpsVercelAppOrigin(origin);
}

const corsOptions = {
  origin: (requestOrigin, callback) => {
    if (!requestOrigin) return callback(null, true);
    if (allowedOriginsNorm.has(normalizeOrigin(requestOrigin))) return callback(null, true);
    if (allowAutoVercelPreviews && isHttpsVercelAppOrigin(requestOrigin)) return callback(null, true);
    if (isAllowedVercelAppOrigin(requestOrigin)) return callback(null, true);
    logger.warn(
      `CORS blocked origin="${requestOrigin}". Set FRONTEND_URL on Render to this exact value (comma-separated for multiple). ` +
        `Currently configured: ${frontendOrigins.join(' | ')}. ` +
        `If FRONTEND_URL is not on Vercel, set CORS_ALLOW_VERCEL_APP=true for preview hosts. ` +
        `If previews should be denied, set CORS_STRICT_VERCEL=true.`
    );
    return callback(null, false);
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  optionsSuccessStatus: 204
};

// Default Helmet sets Cross-Origin-Resource-Policy: same-origin, which blocks the browser
// from reading JSON responses when the SPA is on another origin (e.g. Vercel → Render API).
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);
app.use(cors(corsOptions));

// Handle preflight requests for all routes (same policy as above)
app.options('*', cors(corsOptions));

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Root (Render / health probes)
app.get('/', (req, res) => {
  res.type('text').send(
    'Zip2Extract API is running. Docs: GET /api/health — Auth: POST /api/auth/register (alias POST /api/signup), POST /api/auth/login (alias POST /api/login).'
  );
});

// Legacy paths without /api prefix (Postman / old clients)
app.post('/signup', authLimiter, register);
app.post('/login', authLimiter, login);

// API Routes (aliases first: /api/signup, /api/login)
app.use('/api', publicApiAliases);
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/premium', premiumRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    env: process.env.NODE_ENV || 'development'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found', error: 'Route not found' });
});

// Global error handler (must be last)
app.use(errorHandler);

// Database connection with retry logic
const connectDB = async (retries = 5) => {
  for (let i = 0; i < retries; i++) {
    try {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/zip2extract', {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      logger.info('✅ MongoDB connected successfully');
      return;
    } catch (err) {
      const errorMsg = err.message || JSON.stringify(err);
      logger.error(`❌ MongoDB connection attempt ${i + 1}/${retries} failed: ${errorMsg}`);
      if (i < retries - 1) {
        logger.info(`⏳ Retrying in ${(i + 1) * 2} seconds...`);
        await new Promise(resolve => setTimeout(resolve, (i + 1) * 2000));
      } else {
        logger.error('⚠️  Failed to connect to MongoDB after all retries');
        logger.info('💡 Troubleshooting steps:');
        logger.info('  1. Check MongoDB Atlas cluster is running: https://cloud.mongodb.com');
        logger.info('  2. Verify MONGODB_URI in .env file is correct');
        logger.info('  3. Ensure IP whitelist includes 0.0.0.0/0 in MongoDB Atlas');
        logger.info('  4. Check username/password in connection string');
        logger.info('  5. Test with: npm run test:db');
        process.exit(1);
      }
    }
  }
};

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    logger.info(`🚀 Zip2Extract API running on port ${PORT}`);
    logger.info(`📁 Upload path: ${uploadDir}`);
    logger.info(`🌐 CORS allowed origins: ${frontendOrigins.join(', ')}`);
    cronJobs.init();
  });
};

startServer();

module.exports = app;