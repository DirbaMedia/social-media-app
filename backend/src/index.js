/**
 * Social-Media-Automatisierung – Hauptserver
 * Express-Backend mit PostgreSQL und Cron-Jobs
 */

const env = require('./config/env');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

// Routes importieren
const customersRouter = require('./routes/customers');
const postsRouter = require('./routes/posts');
const dashboardRouter = require('./routes/dashboard');
const contentRouter = require('./routes/content');
const errorHandler = require('./middleware/errorHandler');
const { initScheduler } = require('./services/schedulerService');

const app = express();

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
// Im Produktionsmodus: CORS erlaubt eigene Domain (Frontend wird vom gleichen Server ausgeliefert)
app.use(cors({
  origin: env.nodeEnv === 'production' ? true : env.frontendUrl,
}));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(express.json());

// API-Routes
app.use('/api/customers', customersRouter);
app.use('/api/posts', postsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/content', contentRouter);

// Health-Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Im Produktionsmodus das Frontend aus dem Build-Ordner ausliefern
if (env.nodeEnv === 'production') {
  const fs = require('fs');
  const frontendPath = path.join(__dirname, '../../frontend/dist');
  const indexHtml = path.join(frontendPath, 'index.html');

  if (fs.existsSync(frontendPath)) {
    app.use(express.static(frontendPath));
    // Catch-all nur für Nicht-API-Routes (SPA-Routing)
    app.get(/^(?!\/api).*/, (req, res) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).json({ error: 'Frontend nicht gefunden' });
      }
    });
  } else {
    console.warn('⚠️  Frontend-Build nicht gefunden unter:', frontendPath);
    app.get('/', (req, res) => {
      res.json({ status: 'Backend läuft', info: 'Frontend-Build nicht gefunden. Bitte npm run build ausführen.' });
    });
  }
}

// Globaler Fehler-Handler
app.use(errorHandler);

// Server starten – 0.0.0.0 ist wichtig für Railway/Docker
const HOST = '0.0.0.0';
app.listen(env.port, HOST, () => {
  console.log(`
  ╔════════════════════════════════════════════╗
  ║  Social-Media-App gestartet                ║
  ║  Port: ${env.port}                              ║
  ║  Umgebung: ${env.nodeEnv.padEnd(28)}  ║
  ╚════════════════════════════════════════════╝
  `);

  // Cron-Jobs initialisieren
  initScheduler();
});

module.exports = app;
