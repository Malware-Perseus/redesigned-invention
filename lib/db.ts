import { createClient } from '@libsql/client';

const url = process.env.TURSO_DATABASE_URL || "file:database.sqlite";
const authToken = process.env.TURSO_AUTH_TOKEN;

const db = createClient({
  url: url,
  authToken: authToken,
});

export function getDb() {
  return db;
}

export async function initDb() {
  const client = getDb();
  
  await client.batch([
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch())
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      email TEXT,
      full_name TEXT,
      company_name TEXT DEFAULT 'Pro Renovations',
      company_address TEXT DEFAULT '123 Main Street, City, State - 400001',
      company_phone TEXT DEFAULT '+91 98765 43210',
      company_email TEXT DEFAULT 'info@prorenovations.com',
      company_gst TEXT DEFAULT '29ABCDE1234F1Z5',
      company_logo TEXT,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )`,
    `CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      app_title TEXT DEFAULT 'Interior Estimation System',
      primary_color TEXT DEFAULT '#0f766e',
      secondary_color TEXT DEFAULT '#134e4a',
      invoice_header_text TEXT,
      invoice_footer_text TEXT,
      invoice_show_logo INTEGER DEFAULT 1,
      invoice_accent_color TEXT,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )`,
    `CREATE TABLE IF NOT EXISTS pricing (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      service_name TEXT NOT NULL,
      price_type TEXT NOT NULL CHECK (price_type IN ('area', 'fixed')),
      price REAL NOT NULL,
      unit TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch()),
      UNIQUE(user_id, service_name)
    )`,
    `CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      address TEXT,
      phone TEXT,
      email TEXT,
      property_type TEXT DEFAULT 'Residential',
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )`,
    `CREATE TABLE IF NOT EXISTS estimates (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
      client_name TEXT NOT NULL,
      client_address TEXT,
      client_phone TEXT,
      property_type TEXT DEFAULT 'Residential',
      rooms TEXT NOT NULL DEFAULT '[]',
      total_cost REAL NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'approved', 'rejected')),
      notes TEXT,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )`,
    `CREATE TABLE IF NOT EXISTS user_services (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      price_type TEXT NOT NULL CHECK (price_type IN ('area', 'fixed')),
      base_price REAL NOT NULL,
      unit TEXT NOT NULL,
      category TEXT,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )`,
    `CREATE TABLE IF NOT EXISTS service_options (
      id TEXT PRIMARY KEY,
      service_id TEXT NOT NULL REFERENCES user_services(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      multiplier REAL NOT NULL DEFAULT 1.0,
      price_override REAL,
      created_at INTEGER DEFAULT (unixepoch())
    )`
  ], "write");
}
