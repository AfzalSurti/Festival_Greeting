// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const { ApiError } = require('./errorHandler');

module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Ensure it's an access token, not a refresh token
    if (decoded.type !== 'access') {
      throw ApiError.unauthorized('Invalid token type - access token required');
    }

    req.client = decoded;
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Token expired - use refresh token to get new access token');
    }
    throw ApiError.unauthorized('Invalid token');
  }
};
