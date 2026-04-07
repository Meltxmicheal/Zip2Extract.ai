const Queue = require('bull');
const Redis = require('ioredis');
const { processZipFile } = require('../services/zipProcessor');
const logger = require('../utils/logger');

// Initialize Redis connection
const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: null,
  enableReadyCheck: false
});

// Create ZIP processing queue
const zipQueue = new Queue('zip-processing', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD
  }
});

// Queue event listeners
zipQueue.on('waiting', (jobId) => {
  logger.info(`🔔 Job ${jobId} is waiting`);
});

zipQueue.on('active', (job) => {
  logger.info(`⚙️  Processing job ${job.id}`);
});

zipQueue.on('completed', (job) => {
  logger.info(`✅ Job ${job.id} completed`);
});

zipQueue.on('failed', (job, err) => {
  logger.error(`❌ Job ${job.id} failed:`, err.message);
});

// Process ZIP files from queue
zipQueue.process(async (job) => {
  logger.info(`🎯 Processing ZIP job: ${job.id}`);
  
  try {
    const result = await processZipFile(job.data);
    return result;
  } catch (err) {
    logger.error(`Job ${job.id} processing error:`, err);
    throw err;
  }
});

/**
 * Add ZIP file to processing queue
 */
exports.queueZipForProcessing = async (uploadRecord) => {
  try {
    const job = await zipQueue.add(uploadRecord, {
      attempts: 3, // Retry 3 times on failure
      backoff: {
        type: 'exponential',
        delay: 2000 // Start with 2 second delay
      },
      removeOnComplete: true, // Remove job after completion
      timeout: 30 * 60 * 1000 // 30 minute timeout
    });

    logger.info(`📤 ZIP queued for processing: Job ID ${job.id}`);
    return job.id;
  } catch (err) {
    logger.error('Failed to queue ZIP:', err);
    throw err;
  }
};

/**
 * Get job status
 */
exports.getJobStatus = async (jobId) => {
  try {
    const job = await zipQueue.getJob(jobId);
    
    if (!job) {
      return { status: 'unknown', message: 'Job not found' };
    }

    const state = await job.getState();
    const progress = job.progress();

    return {
      jobId,
      status: state,
      progress,
      data: job.data,
      result: job.returnvalue,
      failedReason: job.failedReason
    };
  } catch (err) {
    logger.error('Failed to get job status:', err);
    return { status: 'error', message: err.message };
  }
};

/**
 * Get queue statistics
 */
exports.getQueueStats = async () => {
  try {
    const counts = await zipQueue.getJobCounts();
    
    return {
      active: counts.active,
      waiting: counts.waiting,
      completed: counts.completed,
      failed: counts.failed,
      delayed: counts.delayed
    };
  } catch (err) {
    logger.error('Failed to get queue stats:', err);
    return null;
  }
};

/**
 * Initialize queue processing
 * Call this in server startup
 */
exports.initializeQueue = async () => {
  try {
    // Wait for Redis connection
    await zipQueue.waitUntilReady();
    logger.info('✅ BullMQ queue initialized and ready');
  } catch (err) {
    logger.error('Failed to initialize queue:', err);
    process.exit(1);
  }
};

/**
 * Graceful shutdown
 */
exports.closeQueue = async () => {
  try {
    await zipQueue.close();
    await redis.quit();
    logger.info('Queue closed gracefully');
  } catch (err) {
    logger.error('Error closing queue:', err);
  }
};

module.exports = {
  zipQueue,
  redis,
  ...exports
};
