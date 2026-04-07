/**
 * Umgebungsvariablen-Validierung
 * Stellt sicher dass alle erforderlichen Variablen gesetzt sind
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../.env') });

const requiredVars = [
  'DATABASE_URL',
  'CLAUDE_API_KEY',
  'GEMINI_API_KEY',
  'DROPBOX_ACCESS_TOKEN',
  'ADMIN_EMAIL',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
];

// Fehlende Variablen sammeln und warnen
const missingVars = requiredVars.filter(v => !process.env[v]);

if (missingVars.length > 0) {
  console.warn(
    '⚠️  Fehlende Umgebungsvariablen:',
    missingVars.join(', '),
    '\nBitte .env Datei prüfen.'
  );
}

module.exports = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  database: { url: process.env.DATABASE_URL },
  claude: { apiKey: process.env.CLAUDE_API_KEY },
  gemini: { apiKey: process.env.GEMINI_API_KEY },
  dropbox: { accessToken: process.env.DROPBOX_ACCESS_TOKEN },
  email: {
    adminEmail: process.env.ADMIN_EMAIL,
    smtp: {
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  },
};
