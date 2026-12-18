-- TableTrex Telemetry D1 Schema (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  day_ist TEXT NOT NULL,
  event_type TEXT NOT NULL,
  path TEXT,
  session_id TEXT,
  visitor_hash TEXT,
  source TEXT,
  medium TEXT,
  campaign TEXT,
  ref TEXT,
  product_id TEXT,
  product_name TEXT,
  value_inr REAL DEFAULT 0,
  meta_json TEXT
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  day_ist TEXT NOT NULL,
  order_ref TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  city_pincode TEXT,
  payment_method TEXT,
  free_assembly INTEGER DEFAULT 0,
  promo_code TEXT,
  total_inr REAL DEFAULT 0,
  items_json TEXT,
  source TEXT,
  campaign TEXT,
  ref TEXT,
  status TEXT DEFAULT 'initiated'
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  day_ist TEXT NOT NULL,
  lead_type TEXT NOT NULL,
  name TEXT,
  phone TEXT,
  email TEXT,
  city_pincode TEXT,
  level TEXT,
  budget TEXT,
  looking_for TEXT,
  source TEXT,
  ref TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_day_type ON events (day_ist, event_type);
CREATE INDEX IF NOT EXISTS idx_events_day_product ON events (day_ist, product_id);
CREATE INDEX IF NOT EXISTS idx_orders_day_status ON orders (day_ist, status);
CREATE INDEX IF NOT EXISTS idx_leads_day_type ON leads (day_ist, lead_type);
