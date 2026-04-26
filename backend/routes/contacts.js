// backend/routes/contacts.js
const express = require('express');
const { pool } = require('../db');
const authMiddleware = require('../middleware/auth');
const { validate, contactSchema, bulkContactsSchema } = require('../middleware/validate');

const router = express.Router();

// Get all contacts for logged in client
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM contacts WHERE client_id = $1 ORDER BY created_at DESC',
      [req.client.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('[GET /contacts] Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// Add single contact
router.post('/', validate(contactSchema), authMiddleware, async (req, res) => {
  const { name, phone_number } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO contacts (client_id, name, phone_number)
       VALUES ($1, $2, $3)
       ON CONFLICT (client_id, phone_number) DO NOTHING
       RETURNING *`,
      [req.client.id, name || '', phone_number]
    );
    if (result.rows.length === 0)
      return res.status(400).json({ error: 'Contact already exists' });
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('[POST /contacts] Error:', err.message);
    res.status(500).json({ error: 'Failed to add contact' });
  }
});

// Bulk import contacts (CSV parsed on frontend, sent as array)
router.post('/bulk', validate(bulkContactsSchema), authMiddleware, async (req, res) => {
  const { contacts } = req.body;

  let added = 0, skipped = 0;
  for (const c of contacts) {
    if (!c.phone_number) { skipped++; continue; }
    try {
      const result = await pool.query(
        `INSERT INTO contacts (client_id, name, phone_number)
         VALUES ($1, $2, $3)
         ON CONFLICT (client_id, phone_number) DO NOTHING
         RETURNING id`,
        [req.client.id, c.name || '', c.phone_number]
      );
      result.rows.length > 0 ? added++ : skipped++;
    } catch { skipped++; }
  }
  res.json({ message: `${added} contacts added, ${skipped} skipped` });
});

// Delete contact
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM contacts WHERE id = $1 AND client_id = $2',
      [req.params.id, req.client.id]
    );
    res.json({ message: 'Contact deleted' });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
