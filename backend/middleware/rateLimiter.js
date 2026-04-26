// backend/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

// General API rate limiter - 100 requests per 15 minutes
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests, please try again after 15 minutes' },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Strict rate limiter for auth endpoints - 5 requests per minute (prevent brute force)
const authLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // Limit each IP to 5 login/register attempts per minute
  message: { error: 'Too many attempts, please try again after 1 minute' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Bulk import limiter - 3 requests per 10 minutes
const bulkImportLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 3, // Limit each IP to 3 bulk imports per 10 minutes
  message: { error: 'Too many bulk imports, please try again after 10 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Message sending limiter - 5 requests per minute
const messageLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // Limit each IP to 5 message send requests per minute
  message: { error: 'Too many message requests, please try again after 1 minute' },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  generalLimiter,
  authLimiter,
  bulkImportLimiter,
  messageLimiter
};
