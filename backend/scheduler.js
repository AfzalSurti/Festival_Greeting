// backend/scheduler.js
const cron = require('node-cron');
const { pool } = require('./db');
const festivals = require('./festivals');
require('dotenv').config();

function getTodayDate() {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${mm}-${dd}`;
}

function getTodayFestivals() {
  const today = getTodayDate();
  return festivals.filter(f => f.date === today);
}

async function generateMessage(festivalName) {
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPEN_ROUTER_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://festival-sender.app',
        'X-Title': 'Festival WhatsApp Sender',
      },
      body: JSON.stringify({
        model: process.env.MODEL_NAME,
        messages: [{
          role: 'user',
          content: `You are writing a WhatsApp festival greeting message for a business to send to their customers in India.

Festival: "${festivalName}"

Write a warm, heartfelt WhatsApp greeting message. Follow this exact structure:
- Line 1: Festival name with 2-3 highly relevant emojis
- Line 2-4: 3 warm wish sentences, each with 1-2 inline emojis
- Last line: A short warm closing with emojis

Rules:
- Total length: 5-6 lines only
- Emojis must be relevant to THIS specific festival
- Tone: warm, genuine, festive — not corporate
- Do NOT write "Dear Customer", signature, or business name
- Output ONLY the message, nothing else`
        }],
        max_tokens: 250,
        temperature: 0.85,
      }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    return data.choices[0].message.content.trim();
  } catch (err) {
    console.error('AI error:', err.message);
    return `✨🎉 Wishing you a very Happy ${festivalName}! 🎊\nMay this day bring joy 😊, prosperity 💰, and happiness 🌟 to you and your family.\nHave a wonderful celebration! 🎉✨`;
  }
}

async function sendWhatsApp(phoneNumberId, accessToken, toNumber, message) {
  try {
    const res = await fetch(
      `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: toNumber,
          type: 'text',
          text: { body: message },
        }),
      }
    );
    const data = await res.json();
    if (data.error) return { success: false, error: data.error.message };
    return { success: true, id: data.messages[0].id };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function runForAllClients() {
  const todayFestivals = getTodayFestivals();
  if (todayFestivals.length === 0) {
    console.log(`📅 [${new Date().toLocaleString('en-IN')}] No festival today.`);
    return;
  }

  console.log(`🎊 Festivals today: ${todayFestivals.map(f => f.name).join(', ')}`);

  // Get all active clients with Meta credentials
  const clientsResult = await pool.query(
    'SELECT * FROM clients WHERE is_active = true AND phone_number_id IS NOT NULL AND access_token IS NOT NULL'
  );
  const clients = clientsResult.rows;
  console.log(`👥 Active clients: ${clients.length}`);

  for (const festival of todayFestivals) {
    const message = await generateMessage(festival.name);
    console.log(`\n📝 Message for ${festival.name}:\n${message}\n`);

    for (const client of clients) {
      // Get all contacts for this client
      const contactsResult = await pool.query(
        'SELECT * FROM contacts WHERE client_id = $1',
        [client.id]
      );
      const contacts = contactsResult.rows;
      console.log(`📤 Sending to ${contacts.length} contacts for: ${client.business_name}`);

      for (let i = 0; i < contacts.length; i++) {
        const contact = contacts[i];
        const result = await sendWhatsApp(
          client.phone_number_id,
          client.access_token,
          contact.phone_number,
          message
        );

        // Log result to DB
        await pool.query(
          `INSERT INTO message_logs (client_id, contact_id, festival_name, message_text, status)
           VALUES ($1, $2, $3, $4, $5)`,
          [client.id, contact.id, festival.name, message, result.success ? 'sent' : 'failed']
        );

        console.log(result.success
          ? `  ✅ ${contact.phone_number}`
          : `  ❌ ${contact.phone_number} — ${result.error}`
        );

        // 2 second gap between messages
        if (i < contacts.length - 1)
          await new Promise(r => setTimeout(r, 2000));
      }
    }
  }
  console.log('\n🎉 All done for today!');
}

// Run every day at 8:00 AM IST
cron.schedule('0 8 * * *', runForAllClients, { timezone: 'Asia/Kolkata' });

console.log('🚀 Scheduler running — fires daily at 8:00 AM IST');
module.exports = { runForAllClients }; // export for manual trigger
