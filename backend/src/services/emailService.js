/**
 * E-Mail-Service
 * Sendet Benachrichtigungen an den Administrator
 */

const nodemailer = require('nodemailer');
const env = require('../config/env');

// SMTP-Transporter erstellen
const transporter = nodemailer.createTransport({
  host: env.email.smtp.host,
  port: env.email.smtp.port,
  secure: env.email.smtp.port === 465,
  auth: {
    user: env.email.smtp.user,
    pass: env.email.smtp.pass,
  },
});

/**
 * Sendet eine Benachrichtigung über neu generierte Posts
 * @param {string} customerName - Name des Kunden
 * @param {number} postCount - Anzahl generierter Posts
 */
async function sendContentReadyEmail(customerName, postCount) {
  const approvalUrl = `${env.frontendUrl}/genehmigung`;

  const mailOptions = {
    from: `"Social Media App" <${env.email.smtp.user}>`,
    to: env.email.adminEmail,
    subject: `📱 Neue Posts für ${customerName} bereit zur Genehmigung`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a1a;">Neue Posts generiert</h2>
        <p>Für <strong>${customerName}</strong> wurden <strong>${postCount} neue Posts</strong> erstellt.</p>
        <p>Bitte prüfe und genehmige die Posts:</p>
        <a href="${approvalUrl}" style="
          display: inline-block;
          padding: 12px 24px;
          background-color: #4F46E5;
          color: white;
          text-decoration: none;
          border-radius: 8px;
          font-weight: bold;
        ">Zur Genehmigungsseite →</a>
        <p style="color: #666; font-size: 12px; margin-top: 24px;">
          Diese E-Mail wurde automatisch von der Social-Media-App gesendet.
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Benachrichtigung für "${customerName}" an ${env.email.adminEmail} gesendet`);
  } catch (error) {
    console.error(`❌ E-Mail konnte nicht gesendet werden: ${error.message}`);
  }
}

/**
 * Sendet eine Benachrichtigung bei Posting-Fehlern
 * @param {string} customerName - Name des Kunden
 * @param {string} errorMessage - Fehlermeldung
 */
async function sendErrorEmail(customerName, errorMessage) {
  const mailOptions = {
    from: `"Social Media App" <${env.email.smtp.user}>`,
    to: env.email.adminEmail,
    subject: `⚠️ Posting-Fehler für ${customerName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Posting fehlgeschlagen</h2>
        <p>Beim automatischen Posting für <strong>${customerName}</strong> ist ein Fehler aufgetreten:</p>
        <pre style="background: #f3f4f6; padding: 12px; border-radius: 8px;">${errorMessage}</pre>
        <p>Bitte prüfe die Konfiguration des Kunden.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error(`❌ Fehler-E-Mail konnte nicht gesendet werden: ${error.message}`);
  }
}

module.exports = { sendContentReadyEmail, sendErrorEmail };
