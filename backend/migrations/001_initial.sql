-- Migration: Initiales Datenbankschema
-- Erstellt alle Tabellen für die Social-Media-Automatisierung

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  website_url VARCHAR(500),
  instagram_handle VARCHAR(255),
  facebook_page_id VARCHAR(255),
  meta_access_token TEXT,
  dropbox_folder VARCHAR(500),
  posts_per_month INTEGER DEFAULT 10,
  story_time TIME DEFAULT '10:00:00',
  story_weekdays INTEGER[] DEFAULT '{1,3,5}',  -- 0=So, 1=Mo, ..., 6=Sa
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  image_path TEXT,
  caption TEXT,
  scheduled_date DATE,
  status VARCHAR(50) DEFAULT 'ausstehend' CHECK (status IN ('ausstehend', 'genehmigt', 'abgelehnt', 'gepostet', 'fehler')),
  platform VARCHAR(50) DEFAULT 'both' CHECK (platform IN ('instagram', 'facebook', 'both')),
  type VARCHAR(50) DEFAULT 'feed' CHECK (type IN ('feed', 'story', 'carousel')),
  meta_post_id VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stories (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  post_time TIME DEFAULT '10:00:00',
  weekdays INTEGER[] DEFAULT '{1,3,5}',
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index für häufige Abfragen
CREATE INDEX IF NOT EXISTS idx_posts_customer_status ON posts(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_posts_scheduled_date ON posts(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_stories_customer_active ON stories(customer_id, active);

-- Automatische Aktualisierung von updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
