/**
 * Posts-Routes
 * Verwaltung der generierten Social-Media-Posts
 */

const express = require('express');
const { param, body, query, validationResult } = require('express-validator');
const db = require('../config/database');

const router = express.Router();

/**
 * GET /api/posts
 * Alle Posts abrufen (optional gefiltert)
 */
router.get('/', async (req, res) => {
  try {
    const { customer_id, status } = req.query;
    let sql = `
      SELECT p.*, c.name as customer_name
      FROM posts p
      JOIN customers c ON p.customer_id = c.id
    `;
    const params = [];
    const conditions = [];

    if (customer_id) {
      params.push(customer_id);
      conditions.push(`p.customer_id = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ' ORDER BY p.scheduled_date ASC, p.created_at DESC';

    const { rows } = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error('Fehler beim Laden der Posts:', error);
    res.status(500).json({ error: 'Posts konnten nicht geladen werden' });
  }
});

/**
 * GET /api/posts/pending
 * Alle ausstehenden Posts pro Kunde (für Genehmigungsseite)
 */
router.get('/pending', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT p.*, c.name as customer_name, c.instagram_handle
      FROM posts p
      JOIN customers c ON p.customer_id = c.id
      WHERE p.status = 'ausstehend'
      ORDER BY c.name ASC, p.scheduled_date ASC
    `);

    // Nach Kunden gruppieren
    const grouped = rows.reduce((acc, post) => {
      if (!acc[post.customer_id]) {
        acc[post.customer_id] = {
          customerId: post.customer_id,
          customerName: post.customer_name,
          instagramHandle: post.instagram_handle,
          posts: [],
        };
      }
      acc[post.customer_id].posts.push(post);
      return acc;
    }, {});

    res.json(Object.values(grouped));
  } catch (error) {
    console.error('Fehler beim Laden der ausstehenden Posts:', error);
    res.status(500).json({ error: 'Ausstehende Posts konnten nicht geladen werden' });
  }
});

/**
 * PUT /api/posts/:id/approve
 * Post genehmigen
 */
router.put('/:id/approve', param('id').isInt(), async (req, res) => {
  try {
    const { rows } = await db.query(
      "UPDATE posts SET status = 'genehmigt' WHERE id = $1 AND status = 'ausstehend' RETURNING *",
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Post nicht gefunden oder bereits bearbeitet' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Fehler beim Genehmigen:', error);
    res.status(500).json({ error: 'Post konnte nicht genehmigt werden' });
  }
});

/**
 * PUT /api/posts/:id/reject
 * Post ablehnen
 */
router.put('/:id/reject', param('id').isInt(), async (req, res) => {
  try {
    const { rows } = await db.query(
      "UPDATE posts SET status = 'abgelehnt' WHERE id = $1 AND status = 'ausstehend' RETURNING *",
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Post nicht gefunden oder bereits bearbeitet' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Fehler beim Ablehnen:', error);
    res.status(500).json({ error: 'Post konnte nicht abgelehnt werden' });
  }
});

/**
 * PUT /api/posts/:id/caption
 * Caption bearbeiten
 */
router.put(
  '/:id/caption',
  [param('id').isInt(), body('caption').trim().notEmpty().withMessage('Caption darf nicht leer sein')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { rows } = await db.query(
        'UPDATE posts SET caption = $1 WHERE id = $2 RETURNING *',
        [req.body.caption, req.params.id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Post nicht gefunden' });
      }
      res.json(rows[0]);
    } catch (error) {
      console.error('Fehler beim Bearbeiten der Caption:', error);
      res.status(500).json({ error: 'Caption konnte nicht aktualisiert werden' });
    }
  }
);

/**
 * POST /api/posts/approve-all/:customerId
 * Alle ausstehenden Posts eines Kunden genehmigen
 */
router.post('/approve-all/:customerId', param('customerId').isInt(), async (req, res) => {
  try {
    const { rowCount } = await db.query(
      "UPDATE posts SET status = 'genehmigt' WHERE customer_id = $1 AND status = 'ausstehend'",
      [req.params.customerId]
    );
    res.json({ message: `${rowCount} Post(s) genehmigt` });
  } catch (error) {
    console.error('Fehler beim Genehmigen aller Posts:', error);
    res.status(500).json({ error: 'Posts konnten nicht genehmigt werden' });
  }
});

module.exports = router;
