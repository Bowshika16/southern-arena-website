import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { DB_PATH, DATA_DIR } from "./config";
import { seed } from "./seed";

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, phone TEXT NOT NULL,
  password_hash TEXT NOT NULL, email_verified INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_codes (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), purpose TEXT NOT NULL,
  code_hash TEXT NOT NULL, expires_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, used_at TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS teams (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, short TEXT NOT NULL, color TEXT NOT NULL, logo_url TEXT
);
CREATE TABLE IF NOT EXISTS competitions (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, short TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE,
  home_team_id INTEGER NOT NULL REFERENCES teams(id), away_team_id INTEGER NOT NULL REFERENCES teams(id),
  competition_id INTEGER NOT NULL REFERENCES competitions(id),
  kickoff_at TEXT NOT NULL, sales_close_at TEXT NOT NULL, venue TEXT NOT NULL, description TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled', published INTEGER NOT NULL DEFAULT 1, featured INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ticket_categories (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, color TEXT NOT NULL,
  seated INTEGER NOT NULL DEFAULT 0, row_size INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ticket_inventory (
  match_id INTEGER NOT NULL REFERENCES matches(id), category_id TEXT NOT NULL REFERENCES ticket_categories(id),
  price INTEGER NOT NULL, total INTEGER NOT NULL, presold INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (match_id, category_id)
);
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY, reference TEXT NOT NULL UNIQUE, user_id INTEGER NOT NULL REFERENCES users(id),
  match_id INTEGER NOT NULL REFERENCES matches(id), status TEXT NOT NULL,
  subtotal INTEGER NOT NULL, fees INTEGER NOT NULL, tax INTEGER NOT NULL, total INTEGER NOT NULL,
  hold_expires_at TEXT NOT NULL, contact_email TEXT NOT NULL, contact_phone TEXT,
  created_at TEXT NOT NULL, confirmed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_match ON bookings(match_id, status);
CREATE TABLE IF NOT EXISTS booking_items (
  id INTEGER PRIMARY KEY, booking_id INTEGER NOT NULL REFERENCES bookings(id), category_id TEXT NOT NULL REFERENCES ticket_categories(id),
  unit_price INTEGER NOT NULL, seat_index INTEGER, seat_label TEXT NOT NULL, holder_name TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_items_booking ON booking_items(booking_id);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY, booking_id INTEGER NOT NULL REFERENCES bookings(id), provider TEXT NOT NULL, method TEXT NOT NULL,
  provider_ref TEXT NOT NULL UNIQUE, status TEXT NOT NULL, amount INTEGER NOT NULL, payer_hint TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payment_events (
  id INTEGER PRIMARY KEY, provider_event_id TEXT NOT NULL UNIQUE, payment_id INTEGER, status TEXT NOT NULL, payload TEXT NOT NULL, received_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY, booking_id INTEGER NOT NULL REFERENCES bookings(id), booking_item_id INTEGER NOT NULL UNIQUE REFERENCES booking_items(id),
  ticket_number TEXT NOT NULL UNIQUE, qr_token TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'valid', issued_at TEXT NOT NULL, used_at TEXT
);
CREATE TABLE IF NOT EXISTS ticket_scans (
  id INTEGER PRIMARY KEY, ticket_id INTEGER REFERENCES tickets(id), result TEXT NOT NULL, gate TEXT, scanned_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL, topic TEXT NOT NULL, booking_reference TEXT, message TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY, recipient TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL, delivered INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY, actor TEXT, action TEXT NOT NULL, entity TEXT, entity_id TEXT, detail TEXT, at TEXT NOT NULL
);
`;

export const nowIso = () => new Date().toISOString();
export const inMinutes = (m) => new Date(Date.now() + m * 60000).toISOString();

const inode = () => { try { return fs.statSync(DB_PATH).ino; } catch { return 0; } };

export function db() {
  const g = globalThis;
  // If the database file was deleted or replaced while this server was running (for example to reset
  // the sample data), the open connection would keep serving the old, deleted copy. Notice that and reopen.
  if (g.__saDb && Date.now() - (g.__saDbChecked || 0) > 1000) {
    g.__saDbChecked = Date.now();
    if (inode() !== g.__saDbInode) { try { g.__saDb.close(); } catch {} g.__saDb = null; }
  }
  if (!g.__saDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const d = new DatabaseSync(DB_PATH);
    d.exec(SCHEMA);
    g.__saDb = d;
    seed(d);
    g.__saDbInode = inode();
    g.__saDbChecked = Date.now();
  }
  return g.__saDb;
}

const plain = (r) => (r ? { ...r } : undefined);
export const get = (sql, ...p) => plain(db().prepare(sql).get(...p));
export const all = (sql, ...p) => db().prepare(sql).all(...p).map(plain);
export const run = (sql, ...p) => db().prepare(sql).run(...p);

/** Run fn inside one write transaction. Do not nest. */
export function tx(fn) {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try { const r = fn(); d.exec("COMMIT"); return r; }
  catch (e) { try { d.exec("ROLLBACK"); } catch {} throw e; }
}

export function audit(actor, action, entity, entityId, detail) {
  run("INSERT INTO audit_log (actor, action, entity, entity_id, detail, at) VALUES (?,?,?,?,?,?)",
    actor ? String(actor) : null, action, entity || null, entityId != null ? String(entityId) : null, detail ? JSON.stringify(detail) : null, nowIso());
}
