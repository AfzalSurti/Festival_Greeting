// backend/routes/messages.js
const express = require('express');
const { pool } = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Send manual custom message to all contacts
router.post('/send', authMiddleware, async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });

  try {
    const clientRes = await pool.query('SELECT * FROM clients WHERE id=$1', [req.client.id]);
    const client = clientRes.rows[0];

    if (!client.is_active)
      return res.status(400).json({ error: 'Account not active yet. Contact GoMindz support.' });
    if (!client.phone_number_id || !client.access_token)
      return res.status(400).json({ error: 'WhatsApp not configured yet.' });

    const contactsRes = await pool.query('SELECT * FROM contacts WHERE client_id=$1', [client.id]);
    const contacts = contactsRes.rows;
    if (contacts.length === 0)
      return res.status(400).json({ error: 'No contacts found. Add contacts first.' });

    let sent = 0, failed = 0;
    for (const contact of contacts) {
      const r = await fetch(`https://graph.facebook.com/v19.0/${client.phone_number_id}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${client.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: contact.phone_number,
          type: 'text',
          text: { body: message }
        })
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
    res.json({ message: `✅ Done — ${sent} sent, ${failed} failed` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
