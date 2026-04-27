// backend/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { pool } = require('../db');
const authMiddleware = require('../middleware/auth');
const { validate, registerSchema, loginSchema } = require('../middleware/validate');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();

// Token expiry settings
const ACCESS_TOKEN_EXPIRY = '15m';  // Short-lived access token
const REFRESH_TOKEN_EXPIRY = '7d';  // Longer-lived refresh token

// Generate refresh token
function generateRefreshToken(payload) {
  return jwt.sign(
    { ...payload, type: 'refresh' },
    process.env.JWT_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
}

// Generate access token
function generateAccessToken(payload) {
  return jwt.sign(
    { ...payload, type: 'access' },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

// Register
router.post('/register', validate(registerSchema), async (req, res) => {
  const { business_name, email, password, plan, whatsapp_number } = req.body;

  try {
    const hashed = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO clients (business_name, email, password, plan, whatsapp_number)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, business_name, email, plan, is_active, whatsapp_number`,
      [business_name, email, hashed, plan || 'starter', whatsapp_number]
    );
    res.status(201).json({
      message: 'Registered successfully. Our team will activate your account within 24 hours.',
      client: result.rows[0]
    });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Email already registered' });
    res.status(500).json({ error: err.message });
  }
});

// Login - returns both access and refresh tokens
router.post('/login', validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  try {
    // Admin login
    if (
      email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase() &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const accessToken = generateAccessToken({ role: 'admin', email: process.env.ADMIN_EMAIL });
      const refreshToken = generateRefreshToken({ role: 'admin', email: process.env.ADMIN_EMAIL });
      return res.json({
        role: 'admin',
        accessToken,
        refreshToken,
        expiresIn: ACCESS_TOKEN_EXPIRY
      });
    }

    // User login
    const result = await pool.query('SELECT * FROM clients WHERE email=$1', [email]);
    const client = result.rows[0];
    if (!client) return res.status(400).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, client.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });

    const accessToken = generateAccessToken({
      id: client.id,
      email: client.email,
      business_name: client.business_name
    });
    const refreshToken = generateRefreshToken({
      id: client.id,
      email: client.email,
      business_name: client.business_name
    });

    res.json({
      role: 'user',
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRY,
      client: {
        id: client.id,
        business_name: client.business_name,
        email: client.email,
        plan: client.plan,
        is_active: client.is_active,
        whatsapp_number: client.whatsapp_number
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Refresh token endpoint
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    if (decoded.type !== 'refresh') {
      throw ApiError.unauthorized('Invalid token type');
    }

    // Generate new access token
    // Remove JWT metadata fields from decoded payload so jsonwebtoken can set fresh timestamps.
    const { type, exp, iat, nbf, jti, ...payload } = decoded;
    const newAccessToken = generateAccessToken(payload);

    res.json({ accessToken: newAccessToken, expiresIn: ACCESS_TOKEN_EXPIRY });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh token expired, please login again' });
    }
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: err.message });
    }
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// Logout (client-side should delete tokens, but we can log it)
router.post('/logout', authMiddleware, (req, res) => {
  // In a more advanced setup, you could add the token to a blacklist
  res.json({ message: 'Logged out successfully' });
});

// Get profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, business_name, email, plan, is_active, whatsapp_number, created_at FROM clients WHERE id=$1',
      [req.client.id]
    );
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
