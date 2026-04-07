/**
 * Dropbox-Service
 * Verwaltet Ordner und Dateien in Dropbox
 */

const { Dropbox } = require('dropbox');
const env = require('../config/env');

// Dropbox-Client initialisieren
const dbx = new Dropbox({ accessToken: env.dropbox.accessToken });

/**
 * Erstellt einen Ordner für einen neuen Kunden
 * @param {string} customerName - Name des Kunden
 * @returns {Promise<string>} Pfad des erstellten Ordners
 */
async function createCustomerFolder(customerName) {
  // Sonderzeichen aus dem Ordnernamen entfernen
  const safeName = customerName.replace(/[^a-zA-Z0-9äöüÄÖÜß\s_-]/g, '').trim();
  const folderPath = `/Kunden/${safeName}`;

  try {
    await dbx.filesCreateFolderV2({ path: folderPath });
    // Unterordner für Stories anlegen
    await dbx.filesCreateFolderV2({ path: `${folderPath}/stories` });
    console.log(`📁 Dropbox-Ordner erstellt: ${folderPath}`);
    return folderPath;
  } catch (error) {
    // Ordner existiert bereits – kein Fehler
    if (error?.error?.error_summary?.includes('path/conflict')) {
      console.log(`📁 Dropbox-Ordner existiert bereits: ${folderPath}`);
      return folderPath;
    }
    throw new Error(`Dropbox-Ordner konnte nicht erstellt werden: ${error.message}`);
  }
}

/**
 * Liest alle Bilddateien aus dem Kundenordner
 * @param {string} folderPath - Dropbox-Ordnerpfad
 * @returns {Promise<Array>} Liste der Bilddateien mit Metadaten
 */
async function listImages(folderPath) {
  try {
    const response = await dbx.filesListFolder({ path: folderPath });
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp'];

    const images = response.result.entries
      .filter(entry =>
        entry['.tag'] === 'file' &&
        imageExtensions.some(ext => entry.name.toLowerCase().endsWith(ext))
      )
      .map(entry => ({
        name: entry.name,
        path: entry.path_lower,
        size: entry.size,
        modified: entry.server_modified,
      }));

    return images;
  } catch (error) {
    throw new Error(`Bilder konnten nicht geladen werden: ${error.message}`);
  }
}

/**
 * Lädt eine Datei aus Dropbox herunter
 * @param {string} filePath - Pfad zur Datei in Dropbox
 * @returns {Promise<Buffer>} Dateiinhalt als Buffer
 */
async function downloadFile(filePath) {
  try {
    const response = await dbx.filesDownload({ path: filePath });
    return response.result.fileBinary;
  } catch (error) {
    throw new Error(`Datei konnte nicht heruntergeladen werden: ${error.message}`);
  }
}

/**
 * Lädt eine Datei nach Dropbox hoch
 * @param {string} folderPath - Zielordner in Dropbox
 * @param {string} fileName - Dateiname
 * @param {Buffer} content - Dateiinhalt
 * @returns {Promise<Object>} Upload-Ergebnis
 */
async function uploadFile(folderPath, fileName, content) {
  try {
    const result = await dbx.filesUpload({
      path: `${folderPath}/${fileName}`,
      contents: content,
      mode: { '.tag': 'overwrite' },
    });
    return result.result;
  } catch (error) {
    throw new Error(`Datei konnte nicht hochgeladen werden: ${error.message}`);
  }
}

/**
 * Liest Story-Dateien aus dem /stories Unterordner
 * @param {string} folderPath - Dropbox-Ordnerpfad des Kunden
 * @returns {Promise<Array>} Liste der Story-Dateien
 */
async function listStoryFiles(folderPath) {
  try {
    const storiesPath = `${folderPath}/stories`;
    const response = await dbx.filesListFolder({ path: storiesPath });

    return response.result.entries
      .filter(entry => entry['.tag'] === 'file')
      .map(entry => ({
        name: entry.name,
        path: entry.path_lower,
        size: entry.size,
      }));
  } catch (error) {
    // Kein Stories-Ordner vorhanden ist kein Fehler
    if (error?.error?.error_summary?.includes('path/not_found')) {
      return [];
    }
    throw new Error(`Story-Dateien konnten nicht geladen werden: ${error.message}`);
  }
}

module.exports = {
  createCustomerFolder,
  listImages,
  downloadFile,
  uploadFile,
  listStoryFiles,
};
