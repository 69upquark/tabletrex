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
  customer_email TEXT,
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

-- Shared Live Admin Stock & Sales Ledger (synced across devices for Owner + Dad)
CREATE TABLE IF NOT EXISTS admin_inventory (
  id TEXT PRIMARY KEY,
  sort_order INTEGER DEFAULT 0,
  category TEXT NOT NULL,
  brand TEXT NOT NULL,
  name TEXT NOT NULL,
  raw_name TEXT,
  pdf_page INTEGER,
  image TEXT,
  specs TEXT,
  red INTEGER DEFAULT 0,
  black INTEGER DEFAULT 0,
  green INTEGER DEFAULT 0,
  blue INTEGER DEFAULT 0,
  violet INTEGER DEFAULT 0,
  qty INTEGER DEFAULT 0,
  cost_price REAL DEFAULT 0,
  sell_price REAL DEFAULT 0,
  mrp_price REAL DEFAULT 0,
  store_product_id TEXT,
  store_product_name TEXT,
  batch_raw TEXT,
  note TEXT,
  archived INTEGER DEFAULT 0,
  updated_at INTEGER NOT NULL,
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS admin_sales (
  id TEXT PRIMARY KEY,
  sold_at TEXT NOT NULL,
  item_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,
  variant TEXT NOT NULL,
  color_key TEXT,
  qty INTEGER NOT NULL,
  unit_sell_price REAL NOT NULL,
  unit_cost_price REAL NOT NULL,
  total_revenue REAL NOT NULL,
  total_cost REAL NOT NULL,
  profit REAL NOT NULL,
  channel TEXT,
  buyer_name TEXT,
  note TEXT,
  sold_by TEXT,
  voided INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO admin_settings (key, value) VALUES ('admin_pin', '2026');

CREATE INDEX IF NOT EXISTS idx_admin_inventory_order ON admin_inventory (sort_order, brand);
CREATE INDEX IF NOT EXISTS idx_admin_sales_sold_at ON admin_sales (sold_at DESC);

-- Custom Storefront Coupons (managed from /admin, validated via /api/coupons/validate)
CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  discount_type TEXT NOT NULL,
  discount_value REAL NOT NULL,
  min_order_inr REAL DEFAULT 0,
  max_discount_inr REAL DEFAULT 0,
  usage_limit INTEGER DEFAULT 0,
  used_count INTEGER DEFAULT 0,
  expires_at TEXT,
  active INTEGER DEFAULT 1,
  note TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO coupons (
  code, discount_type, discount_value, min_order_inr, max_discount_inr,
  usage_limit, used_count, expires_at, active, note, created_at, updated_at
) VALUES (
  'TTXCLUB5', 'percent', 5, 10000, 0,
  0, 0, NULL, 1, 'Default club & combo discount (5% off orders ≥ ₹10,000)', 1766860000000, 1766860000000
);
