/**
 * Content-Routes
 * Manuelle Auslösung der KI-Content-Generierung
 */

const express = require('express');
const { param } = require('express-validator');
const db = require('../config/database');
const schedulerService = require('../services/schedulerService');
const contentService = require('../services/contentService');
const emailService = require('../services/emailService');

const router = express.Router();

/**
 * POST /api/content/generate/:customerId
 * Content-Generierung für einen einzelnen Kunden manuell auslösen
 */
router.post('/generate/:customerId', param('customerId').isInt(), async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM customers WHERE id = $1', [req.params.customerId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Kunde nicht gefunden' });
    }

    const customer = rows[0];

    // Prüfen ob bereits ausstehende Posts für diesen Monat existieren
    const currentMonth = new Date().toISOString().slice(0, 7);
    const { rows: existingPosts } = await db.query(
      `SELECT COUNT(*) as count FROM posts
       WHERE customer_id = $1 AND TO_CHAR(scheduled_date, 'YYYY-MM') = $2 AND status = 'ausstehend'`,
      [customer.id, currentMonth]
    );

    if (parseInt(existingPosts[0].count) > 0) {
      return res.status(409).json({
        error: `Es gibt bereits ${existingPosts[0].count} ausstehende Posts für diesen Monat. Bitte erst genehmigen oder ablehnen.`,
      });
    }

    // Content im Hintergrund generieren
    res.json({ message: `Content-Generierung für "${customer.name}" gestartet. Du erhältst eine E-Mail wenn alles fertig ist.` });

    // Asynchrone Generierung starten
    (async () => {
      try {
        const posts = await contentService.generateMonthlyContent(customer);

        for (const post of posts) {
          await db.query(
            `INSERT INTO posts (customer_id, image_path, caption, scheduled_date, platform, type)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [post.customerId, post.imagePath, post.caption, post.scheduledDate, post.platform, post.type]
          );
        }

        if (posts.length > 0) {
          await emailService.sendContentReadyEmail(customer.name, posts.length);
        }
      } catch (error) {
        console.error(`❌ Content-Generierung fehlgeschlagen:`, error.message);
        await emailService.sendErrorEmail(customer.name, error.message);
      }
    })();
  } catch (error) {
    console.error('Fehler bei der Content-Generierung:', error);
    res.status(500).json({ error: 'Content-Generierung konnte nicht gestartet werden' });
  }
});

/**
 * POST /api/content/generate-all
 * Content-Generierung für alle Kunden manuell auslösen
 */
router.post('/generate-all', async (req, res) => {
  res.json({ message: 'Content-Generierung für alle Kunden gestartet.' });
  schedulerService.generateAllCustomerContent();
});

module.exports = router;
