// backend/index.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

// Validate environment variables before starting
const { validateEnv } = require('./config/env');
validateEnv();

const { initDB } = require('./db');
require('./scheduler');
const { generalLimiter, authLimiter, bulkImportLimiter, messageLimiter } = require('./middleware/rateLimiter');
const { requestLogger, errorLogger } = require('./middleware/logger');
const globalErrorHandler = require('./middleware/errorHandler');

const app = express();

// Security: Trust proxy (for Heroku/reverse proxy deployments)
app.set('trust proxy', 1);

// Security: Helmet for security headers
app.use(helmet());

// CORS: Configured for specific origin
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200
}));

// Body parser
app.use(express.json({ limit: '10mb' })); // Limit body size to prevent DoS

// Logging: Log all requests
app.use(requestLogger);

// Rate limiting: Apply general limiter to all API routes
app.use('/api/', generalLimiter);

// Rate limiting: Strict limits on auth endpoints
app.use('/api/auth', authLimiter);

// Rate limiting: Bulk import limiter
app.use('/api/contacts/bulk', bulkImportLimiter);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/contacts', require('./routes/contacts'));
app.use('/api/logs', require('./routes/logs'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/admin', require('./routes/admin'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Root endpoint
app.get('/', (req, res) => res.json({
  status: 'FestiveSend API running 🚀',
  version: '1.0.0',
  endpoints: {
    health: '/health',
    api: '/api/',
    docs: '/api-docs'
  }
}));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler (must be last)
app.use(globalErrorHandler);

// Error logging (must be after error handler)
app.use(errorLogger);

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await initDB();
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  } catch (err) {
    console.error('❌ Failed to start backend:', err.message);
    console.error('   Check DATABASE_URL, internet connectivity, and Neon allowlist/status.');
    process.exit(1);
  }
}

startServer();
