import crypto from "node:crypto";
import { all, get, run, tx, nowIso, inMinutes, audit } from "./db";
import { config } from "./config";
import { secrets } from "./secrets";
import { ApiError, str } from "./api";
import { categoriesFor, nextSeatIndexes, unavailableSeats, getMatchById } from "./data";
import { seatLabel, money, dateLong, timeShort, summariseSeats } from "./format";
import { sendMail } from "./mail";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const code = (n) => Array.from(crypto.randomBytes(n), (b) => ALPHABET[b % ALPHABET.length]).join("");

async function uniqueReference() {
  for (;;) { const ref = `SA-${String(new Date().getUTCFullYear()).slice(2)}-${code(6)}`; if (!(await get("SELECT 1 x FROM bookings WHERE reference = ?", ref))) return ref; }
}
async function uniqueTicketNumber() {
  for (;;) { const n = `SAT-${code(4)}-${code(4)}-${code(2)}`; if (!(await get("SELECT 1 x FROM tickets WHERE ticket_number = ?", n))) return n; }
}

/** Releases inventory for bookings whose payment window has ended (BR-08). Safe to call often. */
export async function expireHolds() {
  await run("UPDATE bookings SET status = 'expired' WHERE status = 'pending_payment' AND hold_expires_at <= ?", nowIso());
}

/** Prices, fees and totals always come from the database, never from the browser (BR-10). */
export function priceQuote(lines) {
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const fees = count * config.bookingFee;
  const tax = Math.round(((subtotal + fees) * config.taxRatePercent) / 100);
  return { count, subtotal, fees, tax, total: subtotal + fees + tax };
}

/**
 * Creates a booking and holds its inventory for the payment window.
 * `quantities` is { categoryId: qty }. `names` is an optional list of ticket-holder names in ticket order.
 */
export async function createBooking(user, { matchId, quantities, seats = {}, names = [], contactEmail, contactPhone }) {
  if (!user.email_verified) throw new ApiError("Please verify your account before booking.", 403, "unverified");
  return tx(async () => {
    await expireHolds();
    const match = await getMatchById(Number(matchId));
    if (!match) throw new ApiError("That match was not found.", 404, "not_found");
    if (match.state === "cancelled") throw new ApiError("This match has been cancelled. Tickets cannot be booked.", 409, "match_cancelled");
    if (match.state === "sales_closed" || match.state === "past") throw new ApiError("Online sales for this match have closed.", 409, "sales_closed");

    // One open hold per customer per match: starting again releases the earlier one.
    await run("UPDATE bookings SET status = 'expired' WHERE user_id = ? AND match_id = ? AND status = 'pending_payment' AND id NOT IN (SELECT booking_id FROM payments WHERE status = 'pending')", user.id, match.id);
    const waiting = await get("SELECT reference FROM bookings WHERE user_id = ? AND match_id = ? AND status = 'pending_payment'", user.id, match.id);
    if (waiting) throw new ApiError("You already have a payment being confirmed for this match.", 409, "payment_pending", { reference: waiting.reference });

    const cats = await categoriesFor(match.id);
    const lines = [];
    for (const c of cats) {
      const qty = Math.floor(Number(quantities?.[c.id] || 0));
      if (!qty) continue;
      if (qty < 0 || qty > config.maxPerCategory) throw new ApiError(`You can book up to ${config.maxPerCategory} ${c.name} tickets at a time.`, 400, "too_many");
      if (c.soldOut) throw new ApiError(`${c.name} is sold out for this match.`, 409, "sold_out", { category: c.id });
      if (qty > c.available) throw new ApiError(`Only ${c.available} ${c.name} tickets are left. Reduce the quantity and try again.`, 409, "insufficient_inventory", { category: c.id, available: c.available });
      // Exact seats picked on the map: every one must exist, be different and still be free.
      let picked = null;
      if (c.seated && Array.isArray(seats?.[c.id]) && seats[c.id].length) {
        picked = [...new Set(seats[c.id].map(Number))];
        if (picked.length !== qty || picked.some((i) => !Number.isInteger(i) || i < 0 || i >= c.total)) throw new ApiError("That seat selection is not valid. Please choose your seats again.", 400, "bad_seats", { category: c.id });
        const gone = await unavailableSeats(match.id, c);
        const lost = picked.filter((i) => gone.has(i));
        if (lost.length) throw new ApiError(`${lost.length === 1 ? "One of your seats was" : "Some of your seats were"} just taken by someone else (${lost.map((i) => seatLabel(c, i)).join("; ")}). Please choose again.`, 409, "seat_taken", { category: c.id, seats: lost });
        picked.sort((a, b) => a - b);
      }
      lines.push({ cat: c, qty, price: c.price, picked });
    }
    if (!lines.length) throw new ApiError("Choose at least one ticket.", 400, "empty");

    const q = priceQuote(lines);
    const reference = await uniqueReference();
    const bookingId = Number((await run(
      `INSERT INTO bookings (reference, user_id, match_id, status, subtotal, fees, tax, total, hold_expires_at, contact_email, contact_phone, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      reference, user.id, match.id, "pending_payment", q.subtotal, q.fees, q.tax, q.total, inMinutes(config.holdMinutes),
      str(contactEmail, 200) || user.email, str(contactPhone, 40) || user.phone, nowIso())).lastInsertRowid);

    let n = 0;
    for (const l of lines) {
      const chosen = l.cat.seated ? l.picked || (await nextSeatIndexes(match.id, l.cat, l.qty)) : [];
      for (let i = 0; i < l.qty; i++) {
        const idx = l.cat.seated ? chosen[i] : null;
        await run("INSERT INTO booking_items (booking_id, category_id, unit_price, seat_index, seat_label, holder_name) VALUES (?,?,?,?,?,?)",
          bookingId, l.cat.id, l.price, idx, seatLabel(l.cat, idx), str(names[n], 80) || user.name);
        n++;
      }
    }
    await audit(user.id, "booking.created", "booking", reference, { total: q.total, tickets: q.count });
    return reference;
  });
}

function itemsFor(bookingId) {
  return all(`SELECT bi.*, c.name category, c.color, t.ticket_number, t.qr_token, t.status ticket_status, t.used_at
    FROM booking_items bi JOIN ticket_categories c ON c.id = bi.category_id LEFT JOIN tickets t ON t.booking_item_id = bi.id
    WHERE bi.booking_id = ? ORDER BY c.sort, bi.seat_index, bi.id`, bookingId);
}

/** What the customer sees: "payment_pending" while the provider has not answered yet. */
async function shape(b) {
  const items = await itemsFor(b.id);
  const payment = (await get("SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC LIMIT 1", b.id)) || null;
  const groups = [];
  for (const it of items) {
    let g = groups.find((x) => x.categoryId === it.category_id);
    if (!g) groups.push((g = { categoryId: it.category_id, category: it.category, color: it.color, unitPrice: it.unit_price, qty: 0, labels: [] }));
    g.qty++; g.labels.push(it.seat_label);
  }
  for (const g of groups) { g.seats = summariseSeats(g.labels); g.total = g.qty * g.unitPrice; delete g.labels; }
  let view = b.status;
  if (b.status === "pending_payment" && payment?.status === "pending") view = "payment_pending";
  if ((b.status === "pending_payment" || b.status === "expired") && payment?.status === "failed" && b.status === "expired") view = "failed";
  return {
    reference: b.reference, status: b.status, view, match: await getMatchById(b.match_id),
    subtotal: b.subtotal, fees: b.fees, tax: b.tax, total: b.total, count: items.length,
    holdExpiresAt: b.hold_expires_at, createdAt: b.created_at, confirmedAt: b.confirmed_at,
    contactEmail: b.contact_email, contactPhone: b.contact_phone, groups,
    payment: payment && { status: payment.status, method: payment.method, providerRef: payment.provider_ref, updatedAt: payment.updated_at },
    tickets: items.filter((i) => i.ticket_number).map((i) => ({
      number: i.ticket_number, token: i.qr_token, status: i.ticket_status, usedAt: i.used_at,
      category: i.category, color: i.color, seat: i.seat_label, holder: i.holder_name,
    })),
    items: items.map((i) => ({ category: i.category, color: i.color, seat: i.seat_label, holder: i.holder_name })),
    summary: groups.map((g) => `${g.qty} × ${g.category}`).join(", "),
  };
}

export async function getBooking(user, reference) {
  await expireHolds();
  const b = await get("SELECT * FROM bookings WHERE reference = ? AND user_id = ?", String(reference), user.id);
  return b ? shape(b) : null;
}

export async function listBookings(user) {
  await expireHolds();
  const rows = await all("SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC", user.id);
  return Promise.all(rows.map(shape));
}

// ---------------------------------------------------------------- payments

const sign = async (raw) => crypto.createHmac("sha256", (await secrets()).webhook).update(raw).digest("hex");
export const signProviderEvent = sign;

/** Starts a payment for a held booking and returns where to send the customer. */
export async function initiatePayment(user, reference, { method, payerHint }) {
  if (!["mobile_money", "card"].includes(method)) throw new ApiError("Choose a payment method.", 400, "bad_method");
  return tx(async () => {
    await expireHolds();
    const b = await get("SELECT * FROM bookings WHERE reference = ? AND user_id = ?", String(reference), user.id);
    if (!b) throw new ApiError("That booking was not found.", 404, "not_found");
    if (b.status === "confirmed") throw new ApiError("This booking is already paid.", 409, "already_paid");
    if (b.status !== "pending_payment") throw new ApiError("The hold on these tickets has ended. Start a new booking.", 409, "hold_expired");
    const open = await get("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending'", b.id);
    if (open) throw new ApiError("A payment for this booking is still being confirmed. Please do not pay again.", 409, "payment_pending");
    await run("UPDATE payments SET status = 'abandoned', updated_at = ? WHERE booking_id = ? AND status = 'initiated'", nowIso(), b.id);
    const providerRef = `TXN-${crypto.randomInt(10000000, 99999999)}-${code(4)}`;
    await run("INSERT INTO payments (booking_id, provider, method, provider_ref, status, amount, payer_hint, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)",
      b.id, "sandbox", method, providerRef, "initiated", b.total, str(payerHint, 40) || null, nowIso(), nowIso());
    await audit(user.id, "payment.initiated", "booking", b.reference, { providerRef, method });
    // A live gateway adapter would call the provider here and return its hosted payment page.
    return { providerRef, redirectUrl: `/sandbox-pay/${providerRef}` };
  });
}

export async function paymentForProvider(providerRef) {
  const p = await get("SELECT p.*, b.reference, b.total, b.status booking_status, b.match_id FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.provider_ref = ?", String(providerRef));
  return p ? { ...p, match: await getMatchById(p.match_id) } : null;
}

async function issueTickets(bookingId) {
  for (const it of await all("SELECT id FROM booking_items WHERE booking_id = ? AND id NOT IN (SELECT booking_item_id FROM tickets)", bookingId)) {
    await run("INSERT INTO tickets (booking_id, booking_item_id, ticket_number, qr_token, status, issued_at) VALUES (?,?,?,?,?,?)",
      bookingId, it.id, await uniqueTicketNumber(), crypto.randomBytes(24).toString("base64url"), "valid", nowIso());
  }
}

/**
 * Handles a signed notification from the payment provider. This is the only place a booking
 * becomes confirmed (BR-03). Repeated notifications are ignored (no double issue).
 */
export async function handleProviderEvent(rawBody, signature) {
  const expected = Buffer.from(await sign(rawBody));
  const given = Buffer.from(String(signature || ""));
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) throw new ApiError("Invalid signature.", 401, "bad_signature");
  let ev;
  try { ev = JSON.parse(rawBody); } catch { throw new ApiError("Invalid payload.", 400, "bad_payload"); }
  if (!ev?.id || !ev.provider_ref || !["succeeded", "failed", "pending"].includes(ev.status)) throw new ApiError("Invalid payload.", 400, "bad_payload");

  const result = await tx(async () => {
    if (await get("SELECT 1 x FROM payment_events WHERE provider_event_id = ?", String(ev.id))) return { duplicate: true };
    const p = await get("SELECT * FROM payments WHERE provider_ref = ?", String(ev.provider_ref));
    await run("INSERT INTO payment_events (provider_event_id, payment_id, status, payload, received_at) VALUES (?,?,?,?,?)", String(ev.id), p?.id ?? null, ev.status, rawBody, nowIso());
    if (!p) return { unknown: true };
    await expireHolds();
    const b = await get("SELECT * FROM bookings WHERE id = ?", p.booking_id);
    if (p.status === "succeeded") return { duplicate: true };

    if (ev.status === "succeeded") {
      if (Number(ev.amount) !== b.total) {
        await run("UPDATE payments SET status = 'failed', updated_at = ? WHERE id = ?", nowIso(), p.id);
        await audit("provider", "payment.amount_mismatch", "booking", b.reference, { got: ev.amount, expected: b.total });
        return { mail: "failed", booking: b };
      }
      await run("UPDATE payments SET status = 'succeeded', updated_at = ? WHERE id = ?", nowIso(), p.id);
      if (b.status === "confirmed") return { duplicate: true };
      if (b.status === "expired") {
        // Late confirmation after the hold ended: take the tickets back only if they are still free.
        const cats = await categoriesFor(b.match_id);
        const need = await all("SELECT category_id, COUNT(*) n FROM booking_items WHERE booking_id = ? GROUP BY category_id", b.id);
        const fits = need.every((n) => (cats.find((c) => c.id === n.category_id)?.available ?? 0) >= n.n);
        if (!fits) {
          await run("UPDATE bookings SET status = 'refund_due' WHERE id = ?", b.id);
          await audit("provider", "booking.refund_due", "booking", b.reference);
          return { mail: "refund_due", booking: b };
        }
        for (const n of need) {
          const c = cats.find((x) => x.id === n.category_id);
          if (!c.seated) continue;
          const seats = await nextSeatIndexes(b.match_id, c, n.n);
          const its = await all("SELECT id FROM booking_items WHERE booking_id = ? AND category_id = ? ORDER BY id", b.id, c.id);
          for (const [i, it] of its.entries()) await run("UPDATE booking_items SET seat_index = ?, seat_label = ? WHERE id = ?", seats[i], seatLabel(c, seats[i]), it.id);
        }
      }
      await run("UPDATE bookings SET status = 'confirmed', confirmed_at = ? WHERE id = ?", nowIso(), b.id);
      await issueTickets(b.id);
      await audit("provider", "booking.confirmed", "booking", b.reference, { providerRef: p.provider_ref });
      return { mail: "confirmed", booking: b };
    }
    if (ev.status === "pending") {
      await run("UPDATE payments SET status = 'pending', updated_at = ? WHERE id = ?", nowIso(), p.id);
      // Keep the tickets held while the provider decides.
      if (b.status === "pending_payment") await run("UPDATE bookings SET hold_expires_at = MAX(hold_expires_at, ?) WHERE id = ?", inMinutes(config.pendingGraceMinutes), b.id);
      await audit("provider", "payment.pending", "booking", b.reference);
      return { pending: true };
    }
    await run("UPDATE payments SET status = 'failed', updated_at = ? WHERE id = ?", nowIso(), p.id);
    await audit("provider", "payment.failed", "booking", b.reference);
    return { failed: true };
  });

  if (result.mail) {
    const b = result.booking;
    const user = await get("SELECT * FROM users WHERE id = ?", b.user_id);
    const view = await getBooking(user, b.reference);
    const m = view.match;
    if (result.mail === "confirmed") {
      await sendMail({ to: b.contact_email, subject: `Booking confirmed: ${m.title} (${b.reference})`,
        text: `Hello ${user.name},\n\nYour payment is verified and your booking is confirmed.\n\nBooking reference: ${b.reference}\nMatch: ${m.title}\n${dateLong(m.kickoffAt)}, kickoff ${timeShort(m.kickoffAt)}\n${m.venue}\nTickets: ${view.groups.map((g) => `${g.qty} x ${g.category} (${g.seats})`).join("; ")}\nTotal paid: ${money(b.total)}\n\nYour QR tickets: ${config.baseUrl}/bookings/${b.reference}\nShow one QR code per person at the gate. Each ticket can be scanned once.\n\nSouthern Arena Stadium, Bo` });
    } else if (result.mail === "refund_due") {
      await sendMail({ to: b.contact_email, subject: `Payment received after your hold ended (${b.reference})`,
        text: `Hello ${user.name},\n\nYour payment for booking ${b.reference} arrived after the ticket hold ended and the tickets were no longer available. No tickets were issued. Our support team will arrange your refund.\n\nSouthern Arena Stadium, Bo` });
    }
  }
  return result;
}

/** Gate check for future QR scanning: a ticket is accepted once, then refused (BR-09). */
export async function scanTicket(token, gate) {
  return tx(async () => {
    const raw = String(token || "").replace(/^SA1:/, "");
    const t = await get("SELECT t.*, b.match_id, b.status booking_status FROM tickets t JOIN bookings b ON b.id = t.booking_id WHERE t.qr_token = ?", raw);
    let result = "accepted";
    if (!t) result = "unknown";
    else if (t.booking_status !== "confirmed" || t.status === "void") result = "invalid";
    else if (t.status === "used") result = "already_used";
    await run("INSERT INTO ticket_scans (ticket_id, result, gate, scanned_at) VALUES (?,?,?,?)", t?.id ?? null, result, str(gate, 40) || null, nowIso());
    if (result === "accepted") await run("UPDATE tickets SET status = 'used', used_at = ? WHERE id = ?", nowIso(), t.id);
    return { result, ticketNumber: t?.ticket_number || null, usedAt: t?.used_at || null };
  });
}
