# Social-Media-Automatisierung für Agenturen

Vollständige Web-App zur automatisierten Planung, Generierung und Veröffentlichung von Social-Media-Inhalten.

## Funktionen

- **Kundenverwaltung** – Kunden mit Instagram, Facebook und Dropbox-Anbindung anlegen
- **KI-Content-Generierung** – Claude AI erstellt Captions, Gemini gestaltet Bild-Layouts
- **Genehmigungsworkflow** – Posts prüfen, bearbeiten und freigeben bevor sie online gehen
- **Automatisches Posting** – Genehmigte Posts werden termingerecht auf Instagram & Facebook veröffentlicht
- **Story-Automatisierung** – Stories werden an konfigurierten Wochentagen und Uhrzeiten gepostet
- **Dashboard** – Echtzeit-Übersicht über alle Kunden und Post-Status

## Tech-Stack

| Komponente | Technologie |
|---|---|
| Frontend | React 18, Vite, React Router, Lucide Icons |
| Backend | Node.js, Express, node-cron |
| Datenbank | PostgreSQL |
| KI | Claude API (Captions), Gemini API (Bildkomposition) |
| Cloud | Dropbox API (Bildverwaltung) |
| Social Media | Meta Graph API (Instagram & Facebook) |
| E-Mail | Nodemailer (SMTP) |

## Voraussetzungen

- **Node.js** ab Version 18 – [nodejs.org](https://nodejs.org)
- **PostgreSQL** ab Version 14 – [postgresql.org](https://www.postgresql.org/download/)
- **npm** (wird mit Node.js installiert)

## Installation – Schritt für Schritt

### 1. Repository klonen

```bash
cd ~/Desktop
git clone <repository-url>
cd social-media-app
```

### 2. PostgreSQL-Datenbank einrichten

Stelle sicher, dass PostgreSQL läuft, dann erstelle die Datenbank:

```bash
# PostgreSQL-Benutzer und Datenbank erstellen
psql -U postgres
```

```sql
CREATE USER social_app WITH PASSWORD 'sicheres_passwort';
CREATE DATABASE social_media_app OWNER social_app;
GRANT ALL PRIVILEGES ON DATABASE social_media_app TO social_app;
\q
```

### 3. Umgebungsvariablen konfigurieren

Kopiere die Beispieldatei und fülle die Werte aus:

```bash
cp .env.example .env
```

Öffne `.env` und trage folgende Werte ein:

```env
# Datenbank (URL aus Schritt 2)
DATABASE_URL=postgresql://social_app:sicheres_passwort@localhost:5432/social_media_app

# Claude API – https://console.anthropic.com
CLAUDE_API_KEY=sk-ant-...

# Google Gemini API – https://aistudio.google.com/apikey
GEMINI_API_KEY=AIza...

# Dropbox API – https://www.dropbox.com/developers/apps
DROPBOX_ACCESS_TOKEN=sl....

# E-Mail-Benachrichtigungen
ADMIN_EMAIL=deine-email@beispiel.de
SMTP_HOST=smtp.beispiel.de
SMTP_PORT=587
SMTP_USER=benutzer@beispiel.de
SMTP_PASS=dein-smtp-passwort

# Server
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### 4. Abhängigkeiten installieren

```bash
# Root-Abhängigkeiten
npm install

# Backend und Frontend Abhängigkeiten
npm run install:all
```

### 5. Datenbank migrieren

```bash
npm run migrate
```

Du solltest die Ausgabe sehen:
```
🔄 Starte Datenbank-Migration...
✅ 001_initial.sql erfolgreich ausgeführt
🎉 Alle Migrationen abgeschlossen!
```

### 6. App starten

**Entwicklungsmodus** (Frontend + Backend gleichzeitig):

```bash
npm run dev
```

Die App ist dann erreichbar unter:
- **Frontend:** http://localhost:5173
- **Backend-API:** http://localhost:3000/api

**Produktionsmodus:**

```bash
npm run build
npm start
```

Im Produktionsmodus läuft alles auf http://localhost:3000.

## Projektstruktur

```
social-media-app/
├── backend/
│   ├── src/
│   │   ├── config/         # Datenbank- und Umgebungskonfiguration
│   │   ├── middleware/      # Express-Middleware (Fehlerbehandlung)
│   │   ├── routes/          # API-Endpunkte
│   │   │   ├── customers.js # Kundenverwaltung (CRUD)
│   │   │   ├── posts.js     # Posts und Genehmigung
│   │   │   ├── dashboard.js # Dashboard-Daten
│   │   │   └── content.js   # Content-Generierung auslösen
│   │   ├── services/        # Business-Logik
│   │   │   ├── contentService.js   # Claude + Gemini Integration
│   │   │   ├── dropboxService.js   # Dropbox-Dateiverwaltung
│   │   │   ├── emailService.js     # E-Mail-Versand
│   │   │   ├── metaService.js      # Instagram/Facebook Posting
│   │   │   └── schedulerService.js # Cron-Jobs
│   │   └── index.js         # Express-Server Einstiegspunkt
│   ├── migrations/          # SQL-Migrationen
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/           # React-Seiten
│   │   │   ├── Dashboard.jsx    # Übersicht
│   │   │   ├── Customers.jsx    # Kundenliste
│   │   │   ├── CustomerForm.jsx # Kundenformular
│   │   │   └── Approval.jsx     # Genehmigungsseite
│   │   ├── services/
│   │   │   └── api.js       # API-Client
│   │   ├── App.jsx          # Routing und Layout
│   │   ├── main.jsx         # React-Einstiegspunkt
│   │   └── index.css        # Globale Styles
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## API-Endpunkte

| Methode | Pfad | Beschreibung |
|---|---|---|
| GET | `/api/dashboard` | Dashboard-Übersicht |
| GET | `/api/dashboard/stats` | Gesamtstatistiken |
| GET | `/api/customers` | Alle Kunden |
| GET | `/api/customers/:id` | Einzelner Kunde |
| POST | `/api/customers` | Kunde anlegen |
| PUT | `/api/customers/:id` | Kunde bearbeiten |
| DELETE | `/api/customers/:id` | Kunde löschen |
| GET | `/api/posts` | Posts (mit Filter) |
| GET | `/api/posts/pending` | Ausstehende Posts |
| PUT | `/api/posts/:id/approve` | Post genehmigen |
| PUT | `/api/posts/:id/reject` | Post ablehnen |
| PUT | `/api/posts/:id/caption` | Caption bearbeiten |
| POST | `/api/posts/approve-all/:customerId` | Alle Posts genehmigen |
| POST | `/api/content/generate/:customerId` | Content generieren |
| POST | `/api/content/generate-all` | Alle Kunden generieren |
| GET | `/api/health` | Health-Check |

## Automatische Jobs (Cron)

| Zeitplan | Beschreibung |
|---|---|
| `0 8 1 * *` | Am 1. jeden Monats: Content für alle Kunden generieren |
| `0 9 * * *` | Täglich um 09:00: Genehmigte Posts veröffentlichen |
| `0 * * * *` | Stündlich: Stories zur konfigurierten Uhrzeit posten |

## API-Schlüssel einrichten

### Claude API
1. Gehe zu [console.anthropic.com](https://console.anthropic.com)
2. Erstelle einen API-Schlüssel
3. Trage ihn als `CLAUDE_API_KEY` in `.env` ein

### Gemini API
1. Gehe zu [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Erstelle einen API-Schlüssel
3. Trage ihn als `GEMINI_API_KEY` in `.env` ein

### Dropbox API
1. Gehe zu [dropbox.com/developers/apps](https://www.dropbox.com/developers/apps)
2. Erstelle eine neue App mit "Full Dropbox" Zugriff
3. Generiere einen Access-Token
4. Trage ihn als `DROPBOX_ACCESS_TOKEN` in `.env` ein

### Meta (Instagram/Facebook)
1. Gehe zum [Meta Developer Portal](https://developers.facebook.com)
2. Erstelle eine App und aktiviere die Instagram Graph API
3. Verknüpfe deine Facebook-Seite mit einem Instagram Business Account
4. Generiere einen langlebigen Access-Token
5. Trage die Werte pro Kunde in der App ein

## Lizenz

Proprietär – Alle Rechte vorbehalten.
