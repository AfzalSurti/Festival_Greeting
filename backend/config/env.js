// backend/config/env.js

// Required environment variables
const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD'
];

// Optional but recommended environment variables
const optionalEnvVars = [
  'ACCESS_TOKEN',
  'OPEN_ROUTER_KEY',
  'MODEL_NAME',
  'PORT',
  'ADMIN_KEY',
  'FRONTEND_URL',
  'NODE_ENV',
  'LOG_LEVEL'
];

function validateEnv() {
  const missing = requiredEnvVars.filter(key => !process.env[key]);

  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach(key => console.error(`   - ${key}`));
    console.error('\nPlease check your .env file and ensure all required variables are set.');
    process.exit(1);
  }

  // Warn about missing optional vars
  const missingOptional = optionalEnvVars.filter(key => !process.env[key]);
  if (missingOptional.length > 0) {
    console.warn('⚠️  Missing optional environment variables:', missingOptional.join(', '));
  }

  // Validate JWT_SECRET strength
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    console.warn('⚠️  Warning: JWT_SECRET should be at least 32 characters for security');
  }

  // Validate ADMIN_PASSWORD strength
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length < 8) {
    console.warn('⚠️  Warning: ADMIN_PASSWORD should be at least 8 characters for security');
  }

  console.log('✅ Environment variables validated successfully');
}

module.exports = { validateEnv, requiredEnvVars, optionalEnvVars };
