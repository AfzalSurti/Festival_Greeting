// backend/middleware/errorHandler.js
const { logger } = require('./logger');

// Custom error class for API errors
class ApiError extends Error {
  constructor(status, message, isOperational = true) {
    super(message);
    this.status = status;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message) {
    return new ApiError(400, message);
  }

  static unauthorized(message) {
    return new ApiError(401, message);
  }

  static forbidden(message) {
    return new ApiError(403, message);
  }

  static notFound(message) {
    return new ApiError(404, message);
  }

  static conflict(message) {
    return new ApiError(409, message);
  }

  static internal(message) {
    return new ApiError(500, message);
  }
}

// Global error handling middleware
const globalErrorHandler = (err, req, res, next) => {
  // Log the error
  logger.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip
  });

  // Handle Joi validation errors
  if (err.isJoi) {
    return res.status(400).json({
      error: 'Validation Error',
      details: err.details.map(d => ({
        field: d.path.join('.'),
        message: d.message.replace(/["']/g, '')
      }))
    });
  }

  // Handle custom ApiError
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: err.message
    });
  }

  // Handle PostgreSQL unique violation
  if (err.code === '23505') {
    return res.status(409).json({
      error: 'Duplicate entry. This record already exists.'
    });
  }

  // Handle PostgreSQL foreign key violation
  if (err.code === '23503') {
    return res.status(400).json({
      error: 'Invalid reference. The related record does not exist.'
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'Invalid token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Token expired'
    });
  }

  // Default: Internal server error
  // Don't expose stack trace in production
  const isDev = process.env.NODE_ENV !== 'production';
  return res.status(500).json({
    error: 'Internal server error',
    ...(isDev && { details: err.message })
  });
};

module.exports = globalErrorHandler;
module.exports.ApiError = ApiError;
