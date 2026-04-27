// backend/routes/admin.js
const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const {
  validate,
  loginSchema,
  activateClientSchema,
  updateClientCredentialsSchema,
  messageSchema
} = require('../middleware/validate');
require('dotenv').config();

const router = express.Router();

// ── Admin JWT middleware ──
const adminAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ── Admin Login ──
router.post('/login', validate(loginSchema), (req, res) => {
  const { email, password } = req.body;
  if (email !== process.env.ADMIN_EMAIL || password !== process.env.ADMIN_PASSWORD)
    return res.status(401).json({ error: 'Invalid admin credentials' });

  const token = jwt.sign({ role: 'admin', email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token });
});

// ── Get all clients ──
router.get('/clients', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.business_name, c.email, c.plan, c.is_active,
             c.whatsapp_number, c.phone_number_id, c.created_at,
             COUNT(ct.id) as contact_count
      FROM clients c
      LEFT JOIN contacts ct ON ct.client_id = c.id
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `);
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Activate client ──
router.put('/clients/:id/activate', validate(activateClientSchema), adminAuth, async (req, res) => {
  const { phone_number_id, access_token, whatsapp_number } = req.body;
  try {
    const result = await pool.query(
      `UPDATE clients SET is_active=true, phone_number_id=$1, access_token=$2, whatsapp_number=$3
       WHERE id=$4 RETURNING id, business_name, email, is_active, whatsapp_number`,
      [phone_number_id, access_token, whatsapp_number, req.params.id]
    );
    res.json({ message: 'Client activated ✅', client: result.rows[0] });
  } catch (e) {
    console.error('[PUT /clients/:id/activate] Error:', e.message);
    res.status(500).json({ error: 'Failed to activate client' });
  }
});

// ── Edit client activation details ──
router.put('/clients/:id/details', validate(updateClientCredentialsSchema), adminAuth, async (req, res) => {
  const { phone_number_id, access_token, whatsapp_number } = req.body;

  try {
    const result = await pool.query(
      `UPDATE clients
       SET phone_number_id = COALESCE($1, phone_number_id),
           access_token = COALESCE($2, access_token),
           whatsapp_number = COALESCE($3, whatsapp_number)
       WHERE id = $4
       RETURNING id, business_name, email, is_active, whatsapp_number, phone_number_id`,
      [phone_number_id || null, access_token || null, whatsapp_number || null, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }

    res.json({ message: 'Client details updated ✅', client: result.rows[0] });
  } catch (e) {
    console.error('[PUT /clients/:id/details] Error:', e.message);
    res.status(500).json({ error: 'Failed to update client details' });
  }
});

// ── Deactivate client ──
router.put('/clients/:id/deactivate', adminAuth, async (req, res) => {
  try {
    await pool.query('UPDATE clients SET is_active=false WHERE id=$1', [req.params.id]);
    res.json({ message: 'Client deactivated' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Send manual message to all contacts of a client ──
router.post('/clients/:id/send', validate(messageSchema), adminAuth, async (req, res) => {
  const { message } = req.body;

  try {
    const clientRes = await pool.query('SELECT * FROM clients WHERE id=$1', [req.params.id]);
    const client = clientRes.rows[0];
    if (!client) return res.status(404).json({ error: 'Client not found' });
    if (!client.is_active) return res.status(400).json({ error: 'Client not active' });
    if (!client.phone_number_id || !client.access_token)
      return res.status(400).json({ error: 'Client has no Meta credentials' });

    const contactsRes = await pool.query('SELECT * FROM contacts WHERE client_id=$1', [client.id]);
    const contacts = contactsRes.rows;
    if (contacts.length === 0) return res.status(400).json({ error: 'No contacts found' });

    let sent = 0, failed = 0;
    for (const contact of contacts) {
      const r = await fetch(`https://graph.facebook.com/v19.0/${client.phone_number_id}/messages`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${client.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to: contact.phone_number, type: 'text', text: { body: message } })
      });
      const data = await r.json();
      const success = !data.error;
      await pool.query(
        `INSERT INTO message_logs (client_id, contact_id, festival_name, message_text, status)
         VALUES ($1, $2, $3, $4, $5)`,
        [client.id, contact.id, 'Manual Message', message, success ? 'sent' : 'failed']
      );
      success ? sent++ : failed++;
      await new Promise(r => setTimeout(r, 1000));
    }
    res.json({ message: `Done — ${sent} sent, ${failed} failed` });
  } catch (e) {
    console.error('[POST /clients/:id/send] Error:', e.message);
    res.status(500).json({ error: 'Failed to send messages' });
  }
});

// ── Get message logs for a client ──
router.get('/clients/:id/logs', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ml.*, c.name as contact_name, c.phone_number
       FROM message_logs ml
       LEFT JOIN contacts c ON ml.contact_id = c.id
       WHERE ml.client_id=$1 ORDER BY ml.sent_at DESC LIMIT 100`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
