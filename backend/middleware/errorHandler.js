const logger = require('../utils/logger');

exports.errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Server Error';

  // Log all errors
  if (statusCode >= 500) {
    console.error('Server Error:', err);
  }

  if (err.name === 'CastError') { statusCode = 404; message = 'Resource not found'; }
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `${field} already exists`;
  }
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(e => e.message).join(', ');
  }
  if (err.name === 'JsonWebTokenError') { statusCode = 401; message = 'Invalid token'; }
  if (err.name === 'TokenExpiredError') { statusCode = 401; message = 'Token expired'; }
  
  // MongodbError: Document exceeded in size
  if (err.message && err.message.includes('16777216')) {
    statusCode = 413;
    message = 'Project too large to save. Try uploading a smaller ZIP file.';
  }

  const clientMessage =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Something went wrong'
      : message;

  res.status(statusCode).json({
    success: false,
    message: clientMessage,
    error: clientMessage
  });
};
