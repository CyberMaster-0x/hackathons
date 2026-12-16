// SQLite storage (Node built in, zero dependencies).
// Schema is plain relational SQL with no SQLite only tricks in the domain
// tables, so moving to Postgres later is a driver swap, not a redesign:
// ids are text, timestamps are ISO strings, JSON columns hold reasons.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export function openDb(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS sellers (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      business_name TEXT NOT NULL,
      seller_code TEXT NOT NULL UNIQUE,
      plan TEXT NOT NULL DEFAULT 'free',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
      csrf_token TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
      customer_phone TEXT NOT NULL,
      customer_name TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'whatsapp',
      provider TEXT NOT NULL DEFAULT 'twilio',
      status TEXT NOT NULL DEFAULT 'new',
      score INTEGER NOT NULL DEFAULT 0,
      band TEXT NOT NULL DEFAULT 'cold',
      product TEXT NOT NULL DEFAULT '',
      budget INTEGER NOT NULL DEFAULT 0,
      location TEXT NOT NULL DEFAULT '',
      urgency TEXT NOT NULL DEFAULT '',
      reasons_json TEXT NOT NULL DEFAULT '[]',
      raw_text TEXT NOT NULL DEFAULT '',
      message_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_message_at TEXT NOT NULL,
      UNIQUE(seller_id, customer_phone)
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      seller_id TEXT NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
      direction TEXT NOT NULL,
      body TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT '',
      provider_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS customer_routes (
      customer_phone TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_leads_seller_score ON leads(seller_id, score DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_lead ON messages(lead_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_seller ON sessions(seller_id);
  `);
  return db;
}
