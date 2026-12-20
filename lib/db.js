import fs from "node:fs";
import { AsyncLocalStorage } from "node:async_hooks";
import { DB_PATH, DATA_DIR } from "./config";
import { seedStatements } from "./seed";

/**
 * Two databases, one interface. Every query is async.
 *  - Local file (default): Node's built-in SQLite, kept in ./data. Used on your own computer or a server with a disk.
 *  - Turso (when TURSO_DATABASE_URL is set): a hosted SQLite database, needed on hosts such as Vercel
 *    where each page and API route runs separately and no disk is kept.
 */
const TURSO_URL = process.env.TURSO_DATABASE_URL || "";
export const usingTurso = Boolean(TURSO_URL);

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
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

const g = globalThis;
const inTx = g.__saTxStore || (g.__saTxStore = new AsyncLocalStorage());
const STATEMENTS = SCHEMA.split(";").map((s) => s.trim()).filter(Boolean);

// ------------------------------------------------------------ local file (node:sqlite)

const inode = () => { try { return fs.statSync(DB_PATH).ino; } catch { return 0; } };

async function localDb() {
  // If the database file was deleted or replaced while this server was running (for example to reset
  // the sample data), the open connection would keep serving the old, deleted copy. Notice that and reopen.
  if (g.__saDb && Date.now() - (g.__saDbChecked || 0) > 1000) {
    g.__saDbChecked = Date.now();
    if (inode() !== g.__saDbInode) { try { g.__saDb.close(); } catch {} g.__saDb = null; }
  }
  if (!g.__saDb) {
    const { DatabaseSync } = await import("node:sqlite");
    if (!g.__saDb) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const d = new DatabaseSync(DB_PATH);
      d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
      d.exec(SCHEMA);
      if (!d.prepare("SELECT 1 x FROM meta WHERE key = 'seeded'").get()) {
        d.exec("BEGIN");
        try {
          if (d.prepare("SELECT COUNT(*) n FROM matches").get().n > 0) d.prepare("INSERT INTO meta (key, value) VALUES ('seeded', ?)").run(nowIso());
          else for (const [sql, args] of seedStatements()) d.prepare(sql).run(...args);
          d.exec("COMMIT");
        } catch (e) { try { d.exec("ROLLBACK"); } catch {} throw e; }
      }
      g.__saDb = d;
      g.__saDbInode = inode();
      g.__saDbChecked = Date.now();
    }
  }
  return g.__saDb;
}

const plain = (r) => (r ? { ...r } : undefined);
async function localQuery(mode, sql, p) {
  // A transaction owns the single connection: other requests wait until it has finished.
  if (!inTx.getStore()) while (g.__saLock) await g.__saLock;
  const st = (await localDb()).prepare(sql);
  if (mode === "get") return plain(st.get(...p));
  if (mode === "all") return st.all(...p).map(plain);
  const r = st.run(...p);
  return { lastInsertRowid: Number(r.lastInsertRowid), changes: Number(r.changes) };
}

async function localTx(fn) {
  while (g.__saLock) await g.__saLock;
  let release;
  g.__saLock = new Promise((r) => (release = r));
  try {
    const d = await localDb();
    d.exec("BEGIN IMMEDIATE");
    try { const r = await inTx.run({ local: true }, fn); d.exec("COMMIT"); return r; }
    catch (e) { try { d.exec("ROLLBACK"); } catch {} throw e; }
  } finally { g.__saLock = null; release(); }
}

// ------------------------------------------------------------ Turso (libSQL over HTTPS)

function tursoClient() {
  if (!g.__saTurso) {
    g.__saTurso = (async () => {
      // "file:" is only used to test this code path without a Turso account.
      const { createClient } = TURSO_URL.startsWith("file:") ? await import("@libsql/client") : await import("@libsql/client/web");
      const client = createClient({ url: TURSO_URL, authToken: process.env.TURSO_AUTH_TOKEN || undefined, intMode: "number" });
      let seeded = false;
      try { seeded = (await client.execute("SELECT 1 x FROM meta WHERE key = 'seeded'")).rows.length > 0; } catch {}
      if (!seeded) {
        await client.batch(STATEMENTS, "write");
        try { await client.batch(seedStatements().map(([sql, args]) => ({ sql, args })), "write"); }
        catch (e) {
          // Another server instance filled the empty database at the same moment: that is fine.
          const done = (await client.execute("SELECT 1 x FROM meta WHERE key = 'seeded'")).rows.length > 0;
          if (!done) throw e;
        }
      }
      return client;
    })();
    g.__saTurso.catch(() => { g.__saTurso = null; });
  }
  return g.__saTurso;
}

const rowsOf = (rs) => rs.rows.map((row) => Object.fromEntries(rs.columns.map((c, i) => [c, row[i]])));
async function tursoQuery(mode, sql, p) {
  const target = inTx.getStore()?.tx || (await tursoClient());
  const rs = await target.execute({ sql, args: p });
  if (mode === "get") return rowsOf(rs)[0];
  if (mode === "all") return rowsOf(rs);
  return { lastInsertRowid: rs.lastInsertRowid == null ? 0 : Number(rs.lastInsertRowid), changes: rs.rowsAffected };
}

async function tursoTx(fn) {
  const t = await (await tursoClient()).transaction("write");
  try { const r = await inTx.run({ tx: t }, fn); await t.commit(); return r; }
  catch (e) { try { await t.rollback(); } catch {} throw e; }
  finally { t.close(); }
}

// ------------------------------------------------------------ what the rest of the site uses

const query = usingTurso ? tursoQuery : localQuery;
export const get = (sql, ...p) => query("get", sql, p);
export const all = (sql, ...p) => query("all", sql, p);
export const run = (sql, ...p) => query("run", sql, p);

/** Run fn inside one write transaction. Do not nest. Queries made inside fn join the transaction. */
export const tx = (fn) => (usingTurso ? tursoTx(fn) : localTx(fn));

export async function audit(actor, action, entity, entityId, detail) {
  await run("INSERT INTO audit_log (actor, action, entity, entity_id, detail, at) VALUES (?,?,?,?,?,?)",
    actor ? String(actor) : null, action, entity || null, entityId != null ? String(entityId) : null, detail ? JSON.stringify(detail) : null, nowIso());
}
