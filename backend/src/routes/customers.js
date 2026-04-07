/**
 * Kunden-Routes
 * CRUD-Operationen für die Kundenverwaltung
 */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const db = require('../config/database');
const dropboxService = require('../services/dropboxService');

const router = express.Router();

// Standard-Zeitplan: Mo, Mi, Fr aktiv um 10:00
const DEFAULT_SCHEDULE = [
  { day: 0, active: false, time: '10:00' },
  { day: 1, active: true, time: '10:00' },
  { day: 2, active: false, time: '10:00' },
  { day: 3, active: true, time: '10:00' },
  { day: 4, active: false, time: '10:00' },
  { day: 5, active: true, time: '10:00' },
  { day: 6, active: false, time: '10:00' },
];

// Validierungsregeln für Kundendaten
const customerValidation = [
  body('name').trim().notEmpty().withMessage('Kundenname ist erforderlich'),
  body('website_url').optional({ values: 'falsy' }).isURL().withMessage('Ungültige URL'),
  body('instagram_handle').optional().trim(),
  body('facebook_page_id').optional().trim(),
  body('meta_access_token').optional().trim(),
  body('posts_per_month').optional().isInt({ min: 1, max: 100 }).withMessage('Ungültige Posting-Frequenz'),
  body('posting_schedule').optional().isArray({ min: 7, max: 7 }).withMessage('Zeitplan muss 7 Tage enthalten'),
];

/**
 * GET /api/customers
 * Alle Kunden abrufen
 */
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM customers ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Fehler beim Laden der Kunden:', error);
    res.status(500).json({ error: 'Kunden konnten nicht geladen werden' });
  }
});

/**
 * GET /api/customers/:id
 * Einzelnen Kunden abrufen
 */
router.get('/:id', param('id').isInt(), async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM customers WHERE id = $1', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Kunde nicht gefunden' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Fehler beim Laden des Kunden:', error);
    res.status(500).json({ error: 'Kunde konnte nicht geladen werden' });
  }
});

/**
 * POST /api/customers
 * Neuen Kunden anlegen + Dropbox-Ordner erstellen
 */
router.post('/', customerValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    name, website_url, instagram_handle, facebook_page_id,
    meta_access_token, posts_per_month, posting_schedule,
  } = req.body;

  // Dropbox-Ordner erstellen (Fehler verhindert nicht das Anlegen des Kunden)
  let dropboxFolder = `/Kunden/${name}`;
  let dropboxWarning = null;
  try {
    dropboxFolder = await dropboxService.createCustomerFolder(name);
  } catch (error) {
    console.error('⚠️ Dropbox-Ordner konnte nicht erstellt werden:', error.message);
    dropboxWarning = `Dropbox-Ordner konnte nicht erstellt werden: ${error.message}`;
  }

  try {
    const schedule = posting_schedule || DEFAULT_SCHEDULE;

    const { rows } = await db.query(
      `INSERT INTO customers
        (name, website_url, instagram_handle, facebook_page_id, meta_access_token,
         dropbox_folder, posts_per_month, posting_schedule)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        name, website_url || null, instagram_handle || null,
        facebook_page_id || null, meta_access_token || null,
        dropboxFolder, posts_per_month || 10, JSON.stringify(schedule),
      ]
    );

    const response = rows[0];
    if (dropboxWarning) {
      response.warning = dropboxWarning;
    }
    res.status(201).json(response);
  } catch (error) {
    console.error('Fehler beim Anlegen des Kunden:', error);
    res.status(500).json({ error: 'Kunde konnte nicht angelegt werden' });
  }
});

/**
 * PUT /api/customers/:id
 * Kunden aktualisieren
 */
router.put('/:id', [param('id').isInt(), ...customerValidation], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    name, website_url, instagram_handle, facebook_page_id,
    meta_access_token, posts_per_month, posting_schedule,
  } = req.body;

  try {
    const { rows } = await db.query(
      `UPDATE customers SET
        name = $1, website_url = $2, instagram_handle = $3,
        facebook_page_id = $4, meta_access_token = $5,
        posts_per_month = $6, posting_schedule = $7
       WHERE id = $8
       RETURNING *`,
      [
        name, website_url, instagram_handle, facebook_page_id,
        meta_access_token, posts_per_month,
        JSON.stringify(posting_schedule || DEFAULT_SCHEDULE),
        req.params.id,
      ]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Kunde nicht gefunden' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Fehler beim Aktualisieren des Kunden:', error);
    res.status(500).json({ error: 'Kunde konnte nicht aktualisiert werden' });
  }
});

/**
 * DELETE /api/customers/:id
 * Kunden löschen
 */
router.delete('/:id', param('id').isInt(), async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM customers WHERE id = $1',
      [req.params.id]
    );
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Kunde nicht gefunden' });
    }
    res.json({ message: 'Kunde erfolgreich gelöscht' });
  } catch (error) {
    console.error('Fehler beim Löschen des Kunden:', error);
    res.status(500).json({ error: 'Kunde konnte nicht gelöscht werden' });
  }
});

module.exports = router;
