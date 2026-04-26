// backend/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  const { business_name, email, password, plan, whatsapp_number } = req.body;
  if (!business_name || !email || !password || !whatsapp_number)
    return res.status(400).json({ error: 'All fields including WhatsApp number required' });

  const cleaned = whatsapp_number.replace(/[\s+\-()]/g, '');

  try {
    const hashed = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO clients (business_name, email, password, plan, whatsapp_number)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, business_name, email, plan, is_active, whatsapp_number`,
      [business_name, email, hashed, plan || 'starter', cleaned]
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

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    // Single login for both admin and users.
    if (
      email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase() &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const adminToken = jwt.sign(
        { role: 'admin', email: process.env.ADMIN_EMAIL },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );
      return res.json({ role: 'admin', token: adminToken });
    }

    const result = await pool.query('SELECT * FROM clients WHERE email=$1', [email]);
    const client = result.rows[0];
    if (!client) return res.status(400).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, client.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: client.id, email: client.email, business_name: client.business_name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      role: 'user',
      token,
      client: {
        id: client.id, business_name: client.business_name,
        email: client.email, plan: client.plan,
        is_active: client.is_active, whatsapp_number: client.whatsapp_number
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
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
