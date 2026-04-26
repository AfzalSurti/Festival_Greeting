// backend/routes/logs.js
const express = require('express');
const { pool } = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Get message logs for logged in client
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ml.*, c.name as contact_name, c.phone_number
       FROM message_logs ml
       LEFT JOIN contacts c ON ml.contact_id = c.id
       WHERE ml.client_id = $1
       ORDER BY ml.sent_at DESC
       LIMIT 200`,
      [req.client.id]
    );
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get dashboard stats
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const contacts = await pool.query(
      'SELECT COUNT(*) FROM contacts WHERE client_id = $1',
      [req.client.id]
    );
    const totalSent = await pool.query(
      `SELECT COUNT(*) FROM message_logs WHERE client_id = $1 AND status = 'sent'`,
      [req.client.id]
    );
    const totalFailed = await pool.query(
      `SELECT COUNT(*) FROM message_logs WHERE client_id = $1 AND status = 'failed'`,
      [req.client.id]
    );
    const lastSent = await pool.query(
      `SELECT festival_name, sent_at FROM message_logs WHERE client_id = $1 ORDER BY sent_at DESC LIMIT 1`,
      [req.client.id]
    );
    res.json({
      total_contacts: parseInt(contacts.rows[0].count),
      total_sent: parseInt(totalSent.rows[0].count),
      total_failed: parseInt(totalFailed.rows[0].count),
      last_campaign: lastSent.rows[0] || null
    });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
