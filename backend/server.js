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
const fileRoutes = require('./routes/files');
const uploadRoutes = require('./routes/upload');
const premiumRoutes = require('./routes/premium');
const adminRoutes = require('./routes/admin');
const aiRoutes = require('./routes/ai');

const app = express();

// Create upload directory from env (supports absolute Windows paths)
const uploadDir = process.env.UPLOAD_PATH || './uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],  // explicitly allow Auth header
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
}));

// Handle preflight requests for all routes
app.options('*', cors());

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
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
  res.status(404).json({ success: false, message: 'Route not found' });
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
    logger.info(`🌐 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
    cronJobs.init();
  });
};

startServer();

module.exports = app;