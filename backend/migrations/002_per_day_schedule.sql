-- Migration: Individueller Posting-Zeitplan pro Wochentag
-- Jeder Tag kann einzeln aktiviert/deaktiviert werden mit eigener Uhrzeit

ALTER TABLE customers ADD COLUMN IF NOT EXISTS posting_schedule JSONB;

-- Bestehende Kunden migrieren: story_weekdays + story_time → posting_schedule
UPDATE customers
SET posting_schedule = (
  SELECT jsonb_agg(
    jsonb_build_object(
      'day', d.day,
      'active', d.day = ANY(customers.story_weekdays),
      'time', COALESCE(TO_CHAR(customers.story_time, 'HH24:MI'), '10:00')
    )
    ORDER BY d.day
  )
  FROM generate_series(0, 6) AS d(day)
)
WHERE posting_schedule IS NULL;

-- Standard-Wert für neue Kunden setzen
ALTER TABLE customers ALTER COLUMN posting_schedule
SET DEFAULT '[
  {"day": 0, "active": false, "time": "10:00"},
  {"day": 1, "active": true, "time": "10:00"},
  {"day": 2, "active": false, "time": "10:00"},
  {"day": 3, "active": true, "time": "10:00"},
  {"day": 4, "active": false, "time": "10:00"},
  {"day": 5, "active": true, "time": "10:00"},
  {"day": 6, "active": false, "time": "10:00"}
]'::jsonb;
