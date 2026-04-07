/**
 * Datenbank-Konfiguration
 * Verwaltet den PostgreSQL-Verbindungspool
 */

const { Pool } = require('pg');

// SSL-Konfiguration für Railway und andere Cloud-Anbieter
const isProduction = process.env.NODE_ENV === 'production';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: isProduction ? { rejectUnauthorized: false } : false,
});

// Verbindungsfehler abfangen
pool.on('error', (err) => {
  console.error('Unerwarteter Datenbankfehler:', err);
});

/**
 * Führt eine SQL-Abfrage mit Parametern aus
 * @param {string} text - SQL-Abfrage
 * @param {Array} params - Parameter für die Abfrage
 * @returns {Promise<Object>} Abfrageergebnis
 */
const query = (text, params) => pool.query(text, params);

module.exports = { pool, query };
