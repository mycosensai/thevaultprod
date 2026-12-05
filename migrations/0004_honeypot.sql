-- Honeypot hit log for the decoy routes (see api/lib/honeypot.ts).
-- Every visit to the decoy page or the /api/v1/internal/* tarpit is
-- recorded here so probing and scraping attempts can be reviewed.
CREATE TABLE IF NOT EXISTS honeypot_hits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  ip TEXT,
  user_agent TEXT,
  path TEXT,
  method TEXT,
  headers_json TEXT,
  country TEXT
);

CREATE INDEX IF NOT EXISTS idx_honeypot_hits_ip_ts ON honeypot_hits (ip, ts);
CREATE INDEX IF NOT EXISTS idx_honeypot_hits_ts ON honeypot_hits (ts);
