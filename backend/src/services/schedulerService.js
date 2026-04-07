/**
 * Scheduler-Service
 * Verwaltet automatische Cron-Jobs für Content-Generierung und Posting
 */

const cron = require('node-cron');
const db = require('../config/database');
const contentService = require('./contentService');
const metaService = require('./metaService');
const dropboxService = require('./dropboxService');
const emailService = require('./emailService');

/**
 * Startet alle geplanten Cron-Jobs
 */
function initScheduler() {
  // Job 1: Automatische Content-Generierung am 1. jeden Monats um 08:00
  cron.schedule('0 8 1 * *', async () => {
    console.log('🗓️  Monatliche Content-Generierung gestartet...');
    await generateAllCustomerContent();
  });

  // Job 2: Tägliches Posting um 09:00 prüfen
  cron.schedule('0 9 * * *', async () => {
    console.log('📤 Tägliches Posting gestartet...');
    await processScheduledPosts();
  });

  // Job 3: Story-Posting stündlich prüfen (damit Story-Uhrzeiten eingehalten werden)
  cron.schedule('0 * * * *', async () => {
    await processStories();
  });

  console.log('⏰ Scheduler initialisiert');
}

/**
 * Generiert Content für alle aktiven Kunden
 */
async function generateAllCustomerContent() {
  try {
    const { rows: customers } = await db.query('SELECT * FROM customers');

    for (const customer of customers) {
      try {
        const posts = await contentService.generateMonthlyContent(customer);

        // Posts in der Datenbank speichern
        for (const post of posts) {
          await db.query(
            `INSERT INTO posts (customer_id, image_path, caption, scheduled_date, platform, type)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [post.customerId, post.imagePath, post.caption, post.scheduledDate, post.platform, post.type]
          );
        }

        // Admin per E-Mail benachrichtigen
        if (posts.length > 0) {
          await emailService.sendContentReadyEmail(customer.name, posts.length);
        }
      } catch (error) {
        console.error(`❌ Content-Generierung für "${customer.name}" fehlgeschlagen:`, error.message);
        await emailService.sendErrorEmail(customer.name, error.message);
      }
    }
  } catch (error) {
    console.error('❌ Fehler bei der Content-Generierung:', error.message);
  }
}

/**
 * Postet alle genehmigten Posts für den heutigen Tag
 */
async function processScheduledPosts() {
  try {
    const today = new Date().toISOString().split('T')[0];

    // Genehmigte Posts für heute laden
    const { rows: posts } = await db.query(
      `SELECT p.*, c.meta_access_token, c.instagram_handle, c.facebook_page_id, c.name as customer_name
       FROM posts p
       JOIN customers c ON p.customer_id = c.id
       WHERE p.scheduled_date = $1 AND p.status = 'genehmigt'`,
      [today]
    );

    console.log(`📋 ${posts.length} Post(s) für heute geplant`);

    for (const post of posts) {
      try {
        // Temporären Link für das Bild erstellen
        const imageBuffer = await dropboxService.downloadFile(post.image_path);
        // Bild über Dropbox temporär freigeben
        const imageUrl = await getTemporaryImageUrl(post.image_path);

        // Auf Instagram posten
        if (post.platform === 'instagram' || post.platform === 'both') {
          await metaService.postToInstagram({
            accessToken: post.meta_access_token,
            instagramHandle: post.instagram_handle,
            imageUrl,
            caption: post.caption,
          });
          console.log(`  ✅ Instagram-Post für "${post.customer_name}" veröffentlicht`);
        }

        // Auf Facebook posten
        if (post.platform === 'facebook' || post.platform === 'both') {
          await metaService.postToFacebook({
            accessToken: post.meta_access_token,
            facebookPageId: post.facebook_page_id,
            imageUrl,
            caption: post.caption,
          });
          console.log(`  ✅ Facebook-Post für "${post.customer_name}" veröffentlicht`);
        }

        // Status aktualisieren
        await db.query(
          "UPDATE posts SET status = 'gepostet' WHERE id = $1",
          [post.id]
        );
      } catch (error) {
        console.error(`  ❌ Posting-Fehler für Post ${post.id}:`, error.message);
        await db.query(
          "UPDATE posts SET status = 'fehler' WHERE id = $1",
          [post.id]
        );
        await emailService.sendErrorEmail(post.customer_name, error.message);
      }
    }
  } catch (error) {
    console.error('❌ Fehler beim geplanten Posting:', error.message);
  }
}

/**
 * Prüft und postet fällige Stories
 * Nutzt posting_schedule JSONB für individuelle Tageszeiten
 */
async function processStories() {
  try {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentDay = now.getDay(); // 0=So, 1=Mo, ..., 6=Sa

    // Alle Kunden mit Posting-Zeitplan laden
    const { rows: customers } = await db.query('SELECT * FROM customers');

    for (const customer of customers) {
      // Zeitplan für heute aus posting_schedule lesen
      const schedule = customer.posting_schedule || [];
      const todayEntry = schedule.find(s => s.day === currentDay);

      // Prüfen ob heute aktiv ist
      if (!todayEntry || !todayEntry.active) continue;

      // Uhrzeit prüfen (mit 5 Minuten Toleranz)
      const [storyHour, storyMinute] = todayEntry.time.split(':').map(Number);
      if (storyHour !== currentHour || Math.abs(storyMinute - currentMinute) > 5) {
        continue;
      }

      try {
        // Story-Dateien aus Dropbox laden
        const storyFiles = await dropboxService.listStoryFiles(customer.dropbox_folder);
        if (storyFiles.length === 0) continue;

        // Nächste Story posten (rotierend nach Tag)
        const storyIndex = Math.floor(Date.now() / 86400000) % storyFiles.length;
        const storyFile = storyFiles[storyIndex];
        const imageUrl = await getTemporaryImageUrl(storyFile.path);

        await metaService.postInstagramStory({
          accessToken: customer.meta_access_token,
          imageUrl,
        });

        console.log(`📸 Story für "${customer.name}" gepostet`);
      } catch (error) {
        console.error(`❌ Story-Fehler für "${customer.name}":`, error.message);
      }
    }
  } catch (error) {
    console.error('❌ Fehler bei der Story-Verarbeitung:', error.message);
  }
}

/**
 * Erstellt einen temporären öffentlichen Link für ein Dropbox-Bild
 * @param {string} filePath - Pfad in Dropbox
 * @returns {Promise<string>} Temporäre öffentliche URL
 */
async function getTemporaryImageUrl(filePath) {
  const { Dropbox } = require('dropbox');
  const env = require('../config/env');
  const dbx = new Dropbox({ accessToken: env.dropbox.accessToken });

  try {
    const result = await dbx.filesGetTemporaryLink({ path: filePath });
    return result.result.link;
  } catch (error) {
    throw new Error(`Temporärer Link konnte nicht erstellt werden: ${error.message}`);
  }
}

module.exports = {
  initScheduler,
  generateAllCustomerContent,
  processScheduledPosts,
  processStories,
};
