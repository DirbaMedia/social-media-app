/**
 * KI-Content-Service
 * Generiert Captions mit Claude und Bilder mit Gemini
 */

const Anthropic = require('@anthropic-ai/sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const cheerio = require('cheerio');
const axios = require('axios');
const sharp = require('sharp');
const env = require('../config/env');
const dropboxService = require('./dropboxService');

// API-Clients initialisieren
const anthropic = new Anthropic({ apiKey: env.claude.apiKey });
const genAI = new GoogleGenerativeAI(env.gemini.apiKey);

/**
 * Scrapt die Kundenwebseite für Kontext
 * @param {string} url - URL der Kundenwebseite
 * @returns {Promise<string>} Extrahierter Textinhalt
 */
async function scrapeWebsite(url) {
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: { 'User-Agent': 'SocialMediaBot/1.0' },
    });

    const $ = cheerio.load(response.data);

    // Unwichtige Elemente entfernen
    $('script, style, nav, footer, header').remove();

    // Relevante Texte extrahieren
    const title = $('title').text().trim();
    const metaDesc = $('meta[name="description"]').attr('content') || '';
    const headings = $('h1, h2, h3').map((_, el) => $(el).text().trim()).get().join('. ');
    const bodyText = $('p, li').map((_, el) => $(el).text().trim()).get().join(' ');

    // Text auf 2000 Zeichen begrenzen
    const content = `${title}. ${metaDesc}. ${headings}. ${bodyText}`.slice(0, 2000);
    return content;
  } catch (error) {
    console.warn(`⚠️  Webseite konnte nicht geladen werden: ${error.message}`);
    return '';
  }
}

/**
 * Generiert Caption und Content-Idee mit Claude
 * @param {Object} customer - Kundendaten
 * @param {string} websiteContext - Kontext von der Webseite
 * @param {number} postIndex - Index des Posts im Monat
 * @param {number} totalPosts - Gesamtanzahl der Posts
 * @returns {Promise<Object>} Caption und Content-Idee
 */
async function generateCaption(customer, websiteContext, postIndex, totalPosts) {
  const currentMonth = new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [{
      role: 'user',
      content: `Du bist ein Social-Media-Experte für die Marke "${customer.name}".

Webseiten-Kontext: ${websiteContext}
Instagram: @${customer.instagram_handle}
Monat: ${currentMonth}
Post ${postIndex + 1} von ${totalPosts}

Erstelle einen Instagram/Facebook-Post mit:
1. Eine ansprechende Caption (max. 300 Zeichen) auf Deutsch mit passenden Emojis und Hashtags
2. Eine kurze Content-Idee (was das Bild zeigen soll)

Antworte im JSON-Format:
{"caption": "...", "contentIdea": "..."}`,
    }],
  });

  try {
    const responseText = message.content[0].text;
    // JSON aus der Antwort extrahieren
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Kein gültiges JSON in der Antwort');
  } catch (error) {
    // Fallback bei Parse-Fehler
    return {
      caption: `✨ Neuer Beitrag von ${customer.name}! #${customer.instagram_handle}`,
      contentIdea: 'Produktbild mit Markenlogo',
    };
  }
}

/**
 * Erstellt ein Karussell-Layout / Collage mit Gemini + Sharp
 * @param {Array<Buffer>} imageBuffers - Rohbilder als Buffer
 * @param {string} contentIdea - Beschreibung der gewünschten Komposition
 * @returns {Promise<Buffer>} Zusammengesetztes Bild
 */
async function composeImage(imageBuffers, contentIdea) {
  try {
    if (imageBuffers.length === 0) {
      throw new Error('Keine Bilder zum Zusammensetzen vorhanden');
    }

    // Gemini für Layout-Empfehlung nutzen
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const layoutPrompt = `Du bist ein Grafikdesign-Experte.
Content-Idee: ${contentIdea}
Anzahl verfügbarer Bilder: ${imageBuffers.length}

Empfehle ein Layout im JSON-Format:
{"layout": "grid|collage|single", "columns": 2, "rows": 2, "padding": 10, "backgroundColor": "#FFFFFF"}`;

    const result = await model.generateContent(layoutPrompt);
    const layoutText = result.response.text();
    const layoutMatch = layoutText.match(/\{[\s\S]*\}/);
    const layout = layoutMatch
      ? JSON.parse(layoutMatch[0])
      : { layout: 'grid', columns: 2, rows: 2, padding: 10, backgroundColor: '#FFFFFF' };

    // Bilder mit Sharp zusammensetzen
    const targetSize = 1080; // Instagram-Standardgröße
    const padding = layout.padding || 10;
    const cols = Math.min(layout.columns || 2, imageBuffers.length);
    const rows = Math.ceil(imageBuffers.length / cols);

    const cellWidth = Math.floor((targetSize - padding * (cols + 1)) / cols);
    const cellHeight = Math.floor((targetSize - padding * (rows + 1)) / rows);

    // Einzelne Bilder skalieren
    const resizedImages = await Promise.all(
      imageBuffers.slice(0, cols * rows).map(buffer =>
        sharp(buffer)
          .resize(cellWidth, cellHeight, { fit: 'cover' })
          .toBuffer()
      )
    );

    // Compositing-Operationen erstellen
    const compositeOps = resizedImages.map((buffer, index) => ({
      input: buffer,
      left: padding + (index % cols) * (cellWidth + padding),
      top: padding + Math.floor(index / cols) * (cellHeight + padding),
    }));

    // Endbild erstellen
    const composedImage = await sharp({
      create: {
        width: targetSize,
        height: padding + rows * (cellHeight + padding),
        channels: 4,
        background: layout.backgroundColor || '#FFFFFF',
      },
    })
      .composite(compositeOps)
      .jpeg({ quality: 90 })
      .toBuffer();

    return composedImage;
  } catch (error) {
    console.warn(`⚠️  Bildkomposition fehlgeschlagen: ${error.message}`);
    // Fallback: Erstes Bild skaliert zurückgeben
    if (imageBuffers.length > 0) {
      return sharp(imageBuffers[0])
        .resize(1080, 1080, { fit: 'cover' })
        .jpeg({ quality: 90 })
        .toBuffer();
    }
    throw error;
  }
}

/**
 * Generiert alle Posts für einen Kunden für den aktuellen Monat
 * @param {Object} customer - Kundendaten aus der Datenbank
 * @returns {Promise<Array>} Generierte Posts
 */
async function generateMonthlyContent(customer) {
  console.log(`🤖 Generiere Content für "${customer.name}"...`);

  // Webseite scrapen
  const websiteContext = customer.website_url
    ? await scrapeWebsite(customer.website_url)
    : '';

  // Bilder aus Dropbox laden
  const images = await dropboxService.listImages(customer.dropbox_folder);
  if (images.length === 0) {
    console.warn(`⚠️  Keine Bilder für "${customer.name}" gefunden`);
    return [];
  }

  const postsToGenerate = customer.posts_per_month || 10;
  const generatedPosts = [];

  // Posting-Termine berechnen (gleichmäßig über den Monat verteilt)
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const interval = Math.floor(daysInMonth / postsToGenerate);

  for (let i = 0; i < postsToGenerate; i++) {
    try {
      // Caption mit Claude generieren
      const { caption, contentIdea } = await generateCaption(
        customer, websiteContext, i, postsToGenerate
      );

      // Bilder für diesen Post auswählen (rotierend)
      const imageIndices = [];
      const imagesPerPost = Math.min(4, images.length);
      for (let j = 0; j < imagesPerPost; j++) {
        imageIndices.push((i * imagesPerPost + j) % images.length);
      }

      // Bilder herunterladen
      const imageBuffers = await Promise.all(
        imageIndices.map(idx => dropboxService.downloadFile(images[idx].path))
      );

      // Bild zusammensetzen mit Gemini + Sharp
      const composedImage = await composeImage(imageBuffers, contentIdea);

      // Bild in Dropbox speichern
      const fileName = `post_${now.getFullYear()}_${String(now.getMonth() + 1).padStart(2, '0')}_${String(i + 1).padStart(2, '0')}.jpg`;
      await dropboxService.uploadFile(customer.dropbox_folder, fileName, composedImage);

      // Posting-Datum berechnen
      const scheduledDate = new Date(now.getFullYear(), now.getMonth(), 1 + i * interval);

      generatedPosts.push({
        customerId: customer.id,
        imagePath: `${customer.dropbox_folder}/${fileName}`,
        caption,
        scheduledDate,
        platform: 'both',
        type: imagesPerPost > 1 ? 'carousel' : 'feed',
      });

      console.log(`  ✅ Post ${i + 1}/${postsToGenerate} generiert`);
    } catch (error) {
      console.error(`  ❌ Fehler bei Post ${i + 1}: ${error.message}`);
    }
  }

  return generatedPosts;
}

module.exports = {
  scrapeWebsite,
  generateCaption,
  composeImage,
  generateMonthlyContent,
};
