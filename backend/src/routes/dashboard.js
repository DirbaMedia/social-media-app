/**
 * Dashboard-Routes
 * Übersichtsdaten für das Admin-Dashboard
 */

const express = require('express');
const db = require('../config/database');

const router = express.Router();

/**
 * GET /api/dashboard
 * Übersicht aller Kunden mit Post-Status
 */
router.get('/', async (req, res) => {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

    const { rows } = await db.query(`
      SELECT
        c.id,
        c.name,
        c.instagram_handle,
        c.posts_per_month,
        c.created_at,
        -- Anzahl Posts nach Status (aktueller Monat)
        COUNT(CASE WHEN p.status = 'genehmigt' AND TO_CHAR(p.scheduled_date, 'YYYY-MM') = $1 THEN 1 END) AS approved_count,
        COUNT(CASE WHEN p.status = 'ausstehend' AND TO_CHAR(p.scheduled_date, 'YYYY-MM') = $1 THEN 1 END) AS pending_count,
        COUNT(CASE WHEN p.status = 'gepostet' AND TO_CHAR(p.scheduled_date, 'YYYY-MM') = $1 THEN 1 END) AS posted_count,
        COUNT(CASE WHEN p.status = 'fehler' AND TO_CHAR(p.scheduled_date, 'YYYY-MM') = $1 THEN 1 END) AS error_count,
        -- Letzter und nächster Post
        MAX(CASE WHEN p.status = 'gepostet' THEN p.updated_at END) AS last_posted_at,
        MIN(CASE WHEN p.status = 'genehmigt' AND p.scheduled_date >= CURRENT_DATE THEN p.scheduled_date END) AS next_scheduled_date
      FROM customers c
      LEFT JOIN posts p ON c.id = p.customer_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `, [currentMonth]);

    res.json(rows);
  } catch (error) {
    console.error('Fehler beim Laden des Dashboards:', error);
    res.status(500).json({ error: 'Dashboard konnte nicht geladen werden' });
  }
});

/**
 * GET /api/dashboard/stats
 * Gesamtstatistiken
 */
router.get('/stats', async (req, res) => {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7);

    const { rows } = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM customers) AS total_customers,
        COUNT(CASE WHEN status = 'ausstehend' THEN 1 END) AS total_pending,
        COUNT(CASE WHEN status = 'genehmigt' THEN 1 END) AS total_approved,
        COUNT(CASE WHEN status = 'gepostet' AND TO_CHAR(scheduled_date, 'YYYY-MM') = $1 THEN 1 END) AS posted_this_month,
        COUNT(CASE WHEN status = 'fehler' THEN 1 END) AS total_errors
      FROM posts
    `, [currentMonth]);

    res.json(rows[0]);
  } catch (error) {
    console.error('Fehler beim Laden der Statistiken:', error);
    res.status(500).json({ error: 'Statistiken konnten nicht geladen werden' });
  }
});

module.exports = router;
