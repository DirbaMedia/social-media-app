/**
 * Migrations-Runner
 * Führt alle SQL-Migrationen in der richtigen Reihenfolge aus
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function runMigrations() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    console.log('🔄 Starte Datenbank-Migration...');

    // Migrations-Tracking-Tabelle erstellen
    await pool.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Alle SQL-Dateien im Ordner lesen
    const migrationFiles = fs.readdirSync(__dirname)
      .filter(f => f.endsWith('.sql'))
      .sort();

    for (const file of migrationFiles) {
      // Prüfen ob Migration bereits ausgeführt wurde
      const { rows } = await pool.query(
        'SELECT id FROM migrations WHERE filename = $1',
        [file]
      );

      if (rows.length > 0) {
        console.log(`⏭️  Überspringe ${file} (bereits ausgeführt)`);
        continue;
      }

      // Migration ausführen
      const sql = fs.readFileSync(path.join(__dirname, file), 'utf-8');
      await pool.query(sql);
      await pool.query('INSERT INTO migrations (filename) VALUES ($1)', [file]);
      console.log(`✅ ${file} erfolgreich ausgeführt`);
    }

    console.log('🎉 Alle Migrationen abgeschlossen!');
  } catch (error) {
    console.error('❌ Migrationsfehler:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigrations();
