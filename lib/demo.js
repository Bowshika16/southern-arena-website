import crypto from "node:crypto";
import zlib from "node:zlib";
import { cookies } from "next/headers";
import { all, get, run, tx } from "./db";
import { config } from "./config";
import { secrets } from "./secrets";

/**
 * Demo mode without a shared database (config.statelessDemo).
 * Each page and API route keeps its own temporary copy of the data, so a booking made by one of them is
 * unknown to the others. To keep the journey working, the customer's latest booking is carried in a signed
 * cookie: whoever changes it saves a snapshot, and whoever reads it first loads the snapshot into its own copy.
 * Only the latest booking is carried, and seats taken by other visitors are not shared.
 */
const COOKIE = "sa_demo";
const loaded = globalThis.__saDemoLoaded || (globalThis.__saDemoLoaded = new Map());

const mac = async (body) => crypto.createHmac("sha256", (await secrets()).auth).update(body).digest("base64url");

/** Save the given booking of this user into the cookie. Call after anything that changes a booking. */
export async function saveSnapshot(user, reference) {
  if (!config.statelessDemo || !reference) return;
  const b = await get("SELECT * FROM bookings WHERE reference = ? AND user_id = ?", String(reference), user.id);
  if (!b) return;
  const items = await all("SELECT * FROM booking_items WHERE booking_id = ? ORDER BY id", b.id);
  const pays = (await all("SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC LIMIT 3", b.id)).reverse();
  const tickets = await all("SELECT * FROM tickets WHERE booking_id = ? ORDER BY id", b.id);
  const snap = {
    v: Date.now(),
    b: [b.reference, b.match_id, b.status, b.subtotal, b.fees, b.tax, b.total, b.hold_expires_at, b.contact_email, b.contact_phone, b.created_at, b.confirmed_at],
    i: items.map((it) => {
      const t = tickets.find((x) => x.booking_item_id === it.id);
      return [it.category_id, it.unit_price, it.seat_index, it.seat_label, it.holder_name, t ? [t.ticket_number, t.qr_token, t.status, t.issued_at, t.used_at] : 0];
    }),
    p: pays.map((p) => [p.provider, p.method, p.provider_ref, p.status, p.amount, p.payer_hint, p.created_at, p.updated_at]),
  };
  const body = zlib.deflateRawSync(JSON.stringify(snap)).toString("base64url");
  if (body.length > 3800) return; // would not fit in a cookie
  (await cookies()).set(COOKIE, `${body}.${await mac(body)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 14 * 86400 });
  loaded.set(`${user.id}:${b.reference}`, snap.v);
}

/** Load the snapshot from the cookie into this server's own copy of the data, if it is newer than what is there. */
export async function loadSnapshot(user) {
  if (!config.statelessDemo) return;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return;
  const [body, sig] = raw.split(".");
  let snap;
  try {
    const want = Buffer.from(await mac(body)), given = Buffer.from(String(sig || ""));
    if (want.length !== given.length || !crypto.timingSafeEqual(want, given)) return;
    snap = JSON.parse(zlib.inflateRawSync(Buffer.from(body, "base64url")).toString("utf8"));
  } catch { return; }
  const [reference, matchId, status, subtotal, fees, tax, total, holdExpiresAt, contactEmail, contactPhone, createdAt, confirmedAt] = snap.b;
  const key = `${user.id}:${reference}`;
  if (loaded.get(key) === snap.v) return;
  await tx(async () => {
    const old = await get("SELECT id, user_id FROM bookings WHERE reference = ?", reference);
    if (old) {
      await run("DELETE FROM ticket_scans WHERE ticket_id IN (SELECT id FROM tickets WHERE booking_id = ?)", old.id);
      await run("DELETE FROM tickets WHERE booking_id = ?", old.id);
      await run("DELETE FROM payments WHERE booking_id = ?", old.id);
      await run("DELETE FROM booking_items WHERE booking_id = ?", old.id);
      await run("DELETE FROM bookings WHERE id = ?", old.id);
    }
    const id = (await run("INSERT INTO bookings (reference, user_id, match_id, status, subtotal, fees, tax, total, hold_expires_at, contact_email, contact_phone, created_at, confirmed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
      reference, user.id, matchId, status, subtotal, fees, tax, total, holdExpiresAt, contactEmail, contactPhone, createdAt, confirmedAt)).lastInsertRowid;
    for (const [cat, price, idx, label, holder, t] of snap.i) {
      const item = (await run("INSERT INTO booking_items (booking_id, category_id, unit_price, seat_index, seat_label, holder_name) VALUES (?,?,?,?,?,?)", id, cat, price, idx, label, holder)).lastInsertRowid;
      if (t) await run("INSERT OR IGNORE INTO tickets (booking_id, booking_item_id, ticket_number, qr_token, status, issued_at, used_at) VALUES (?,?,?,?,?,?,?)", id, item, t[0], t[1], t[2], t[3], t[4]);
    }
    for (const p of snap.p) await run("INSERT OR IGNORE INTO payments (booking_id, provider, method, provider_ref, status, amount, payer_hint, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)", id, ...p);
  });
  loaded.set(key, snap.v);
}
