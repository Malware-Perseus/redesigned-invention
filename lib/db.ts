import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(process.cwd(), 'database.sqlite');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

export function getDb() {
  return db;
}

export function initDb() {
  const db = getDb();
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profiles (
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
    );

    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      app_title TEXT DEFAULT 'Interior Estimation System',
      primary_color TEXT DEFAULT '#0f766e',
      secondary_color TEXT DEFAULT '#134e4a',
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS pricing (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      service_name TEXT NOT NULL,
      price_type TEXT NOT NULL CHECK (price_type IN ('area', 'fixed')),
      price REAL NOT NULL,
      unit TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch()),
      UNIQUE(user_id, service_name)
    );

    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      address TEXT,
      phone TEXT,
      email TEXT,
      property_type TEXT DEFAULT 'Residential',
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS estimates (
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
    );

    -- New tables for dynamic services
    CREATE TABLE IF NOT EXISTS user_services (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      price_type TEXT NOT NULL CHECK (price_type IN ('area', 'fixed')),
      base_price REAL NOT NULL,
      unit TEXT NOT NULL,
      category TEXT,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS service_options (
      id TEXT PRIMARY KEY,
      service_id TEXT NOT NULL REFERENCES user_services(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      multiplier REAL NOT NULL DEFAULT 1.0,
      price_override REAL,
      created_at INTEGER DEFAULT (unixepoch())
    );
  `);

  // Migrate settings table for invoice customization
  try {
    const columns = db.pragma('table_info(settings)') as any[];
    const hasInvoiceHeader = columns.some((col: any) => col.name === 'invoice_header_text');
    
    if (!hasInvoiceHeader) {
      db.exec(`
        ALTER TABLE settings ADD COLUMN invoice_header_text TEXT;
        ALTER TABLE settings ADD COLUMN invoice_footer_text TEXT;
        ALTER TABLE settings ADD COLUMN invoice_show_logo INTEGER DEFAULT 1;
        ALTER TABLE settings ADD COLUMN invoice_accent_color TEXT;
      `);
    }
  } catch (e) {
    console.error('Error migrating settings table:', e);
  }
}

// Initialize DB on module load if it doesn't exist (or just run ensure tables)
try {
  initDb();
} catch (error) {
  console.error('Failed to initialize database:', error);
}