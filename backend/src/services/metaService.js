/**
 * Meta Graph API Service
 * Postet Inhalte auf Instagram und Facebook
 */

const axios = require('axios');

const META_API_URL = 'https://graph.facebook.com/v21.0';

/**
 * Postet ein Bild auf Instagram
 * @param {Object} params - Post-Parameter
 * @param {string} params.accessToken - Meta-Access-Token
 * @param {string} params.instagramHandle - Instagram-Benutzername
 * @param {string} params.imageUrl - URL des Bildes (öffentlich zugänglich)
 * @param {string} params.caption - Bildunterschrift
 * @returns {Promise<Object>} Ergebnis mit Post-ID
 */
async function postToInstagram({ accessToken, instagramHandle, imageUrl, caption }) {
  try {
    // Schritt 1: Instagram Business Account ID ermitteln
    const accountResponse = await axios.get(`${META_API_URL}/me/accounts`, {
      params: { access_token: accessToken },
    });

    const page = accountResponse.data.data[0];
    if (!page) {
      throw new Error('Keine Facebook-Seite gefunden');
    }

    // Instagram-Account über die Seite ermitteln
    const igResponse = await axios.get(
      `${META_API_URL}/${page.id}`,
      { params: { fields: 'instagram_business_account', access_token: accessToken } }
    );

    const igAccountId = igResponse.data.instagram_business_account?.id;
    if (!igAccountId) {
      throw new Error('Kein Instagram Business Account mit der Seite verknüpft');
    }

    // Schritt 2: Container erstellen
    const containerResponse = await axios.post(
      `${META_API_URL}/${igAccountId}/media`,
      null,
      {
        params: {
          image_url: imageUrl,
          caption,
          access_token: accessToken,
        },
      }
    );

    const containerId = containerResponse.data.id;

    // Schritt 3: Container veröffentlichen
    const publishResponse = await axios.post(
      `${META_API_URL}/${igAccountId}/media_publish`,
      null,
      {
        params: {
          creation_id: containerId,
          access_token: accessToken,
        },
      }
    );

    return { platform: 'instagram', postId: publishResponse.data.id };
  } catch (error) {
    const message = error.response?.data?.error?.message || error.message;
    throw new Error(`Instagram-Posting fehlgeschlagen: ${message}`);
  }
}

/**
 * Postet ein Bild auf Facebook
 * @param {Object} params - Post-Parameter
 * @param {string} params.accessToken - Meta-Access-Token
 * @param {string} params.facebookPageId - Facebook-Seiten-ID
 * @param {string} params.imageUrl - URL des Bildes
 * @param {string} params.caption - Bildunterschrift
 * @returns {Promise<Object>} Ergebnis mit Post-ID
 */
async function postToFacebook({ accessToken, facebookPageId, imageUrl, caption }) {
  try {
    // Seiten-Token abrufen
    const pagesResponse = await axios.get(`${META_API_URL}/me/accounts`, {
      params: { access_token: accessToken },
    });

    const page = pagesResponse.data.data.find(p => p.id === facebookPageId);
    const pageToken = page?.access_token || accessToken;

    // Bild auf der Seite posten
    const response = await axios.post(
      `${META_API_URL}/${facebookPageId}/photos`,
      null,
      {
        params: {
          url: imageUrl,
          message: caption,
          access_token: pageToken,
        },
      }
    );

    return { platform: 'facebook', postId: response.data.id };
  } catch (error) {
    const message = error.response?.data?.error?.message || error.message;
    throw new Error(`Facebook-Posting fehlgeschlagen: ${message}`);
  }
}

/**
 * Postet eine Story auf Instagram
 * @param {Object} params - Story-Parameter
 * @param {string} params.accessToken - Meta-Access-Token
 * @param {string} params.imageUrl - URL des Story-Bildes
 * @returns {Promise<Object>} Ergebnis mit Story-ID
 */
async function postInstagramStory({ accessToken, imageUrl }) {
  try {
    // Instagram Business Account ermitteln
    const accountResponse = await axios.get(`${META_API_URL}/me/accounts`, {
      params: { access_token: accessToken },
    });

    const page = accountResponse.data.data[0];
    const igResponse = await axios.get(
      `${META_API_URL}/${page.id}`,
      { params: { fields: 'instagram_business_account', access_token: accessToken } }
    );

    const igAccountId = igResponse.data.instagram_business_account?.id;

    // Story-Container erstellen
    const containerResponse = await axios.post(
      `${META_API_URL}/${igAccountId}/media`,
      null,
      {
        params: {
          image_url: imageUrl,
          media_type: 'STORIES',
          access_token: accessToken,
        },
      }
    );

    // Story veröffentlichen
    const publishResponse = await axios.post(
      `${META_API_URL}/${igAccountId}/media_publish`,
      null,
      {
        params: {
          creation_id: containerResponse.data.id,
          access_token: accessToken,
        },
      }
    );

    return { platform: 'instagram_story', postId: publishResponse.data.id };
  } catch (error) {
    const message = error.response?.data?.error?.message || error.message;
    throw new Error(`Instagram Story fehlgeschlagen: ${message}`);
  }
}

module.exports = { postToInstagram, postToFacebook, postInstagramStory };
