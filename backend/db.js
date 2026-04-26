// backend/db.js
const { Pool } = require('pg');
require('dotenv').config();

const DB_CONNECTION_TIMEOUT_MS = Number(process.env.DB_CONNECTION_TIMEOUT_MS || 10000);
const DB_MAX_RETRIES = Number(process.env.DB_MAX_RETRIES || 5);
const DB_RETRY_DELAY_MS = Number(process.env.DB_RETRY_DELAY_MS || 2000);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  // Connection pool settings for scalability
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: DB_CONNECTION_TIMEOUT_MS
});

async function connectWithRetry() {
  let lastError;

  for (let attempt = 1; attempt <= DB_MAX_RETRIES; attempt += 1) {
    try {
      const client = await pool.connect();
      if (attempt > 1) {
        console.log(`✅ Database connected on retry ${attempt}/${DB_MAX_RETRIES}`);
      }
      return client;
    } catch (err) {
      lastError = err;
      const isLastAttempt = attempt === DB_MAX_RETRIES;

      console.error(
        `❌ DB connection attempt ${attempt}/${DB_MAX_RETRIES} failed: ${err.message}`
      );

      if (!isLastAttempt) {
        await new Promise(resolve => setTimeout(resolve, DB_RETRY_DELAY_MS));
      }
    }
  }

  throw lastError;
}

async function initDB() {
  const client = await connectWithRetry();
  try {
    // Create tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS clients (
        id SERIAL PRIMARY KEY,
        business_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        phone_number_id VARCHAR(100),
        access_token TEXT,
        whatsapp_number VARCHAR(20),
        plan VARCHAR(50) DEFAULT 'starter',
        is_active BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS contacts (
        id SERIAL PRIMARY KEY,
        client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
        name VARCHAR(255),
        phone_number VARCHAR(20) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(client_id, phone_number)
      );

      CREATE TABLE IF NOT EXISTS message_logs (
        id SERIAL PRIMARY KEY,
        client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
        contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
        festival_name VARCHAR(255),
        message_text TEXT,
        status VARCHAR(20) DEFAULT 'pending',
        sent_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Database tables created');

    // Create indexes for query performance
    await client.query(`
      -- Index on clients email for fast login lookups
      CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);

      -- Index on clients is_active for filtering active clients
      CREATE INDEX IF NOT EXISTS idx_clients_is_active ON clients(is_active);

      -- Index on contacts client_id for fast client contact lookups
      CREATE INDEX IF NOT EXISTS idx_contacts_client_id ON contacts(client_id);

      -- Index on contacts phone_number for duplicate checks
      CREATE INDEX IF NOT EXISTS idx_contacts_phone ON contacts(phone_number);

      -- Index on message_logs client_id for fast log retrieval per client
      CREATE INDEX IF NOT EXISTS idx_message_logs_client_id ON message_logs(client_id);

      -- Index on message_logs sent_at for recent logs queries
      CREATE INDEX IF NOT EXISTS idx_message_logs_sent_at ON message_logs(sent_at);

      -- Composite index for common query pattern: client + status
      CREATE INDEX IF NOT EXISTS idx_message_logs_client_status ON message_logs(client_id, status);
    `);
    console.log('✅ Database indexes created');

  } catch (err) {
    console.error('❌ Database initialization failed:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

// Helper function to safely close the pool on shutdown
async function closeDB() {
  await pool.end();
  console.log('Database pool closed');
}

module.exports = { pool, initDB, closeDB };
