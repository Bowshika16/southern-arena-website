import { all, get, nowIso } from "./db";
import { config } from "./config";
import { seatLabel } from "./format";

const MATCH_SQL = `
SELECT m.*, h.name home_name, h.short home_short, h.color home_color, a.name away_name, a.short away_short, a.color away_color,
       c.name competition, c.short competition_short
FROM matches m JOIN teams h ON h.id = m.home_team_id JOIN teams a ON a.id = m.away_team_id JOIN competitions c ON c.id = m.competition_id`;

/** Tickets that count against inventory: confirmed, or held and not yet expired. */
async function takenByCategory(matchId) {
  const rows = await all(`SELECT bi.category_id, COUNT(*) n FROM booking_items bi JOIN bookings b ON b.id = bi.booking_id
    WHERE b.match_id = ? AND (b.status = 'confirmed' OR (b.status = 'pending_payment' AND b.hold_expires_at > ?)) GROUP BY bi.category_id`, matchId, nowIso());
  return Object.fromEntries(rows.map((r) => [r.category_id, r.n]));
}

export async function takenSeatIndexes(matchId, categoryId) {
  return new Set((await all(`SELECT bi.seat_index i FROM booking_items bi JOIN bookings b ON b.id = bi.booking_id
    WHERE b.match_id = ? AND bi.category_id = ? AND bi.seat_index IS NOT NULL
      AND (b.status = 'confirmed' OR (b.status = 'pending_payment' AND b.hold_expires_at > ?))`, matchId, categoryId, nowIso())).map((r) => r.i));
}

// Seats sold before online sales opened. The database only stores how many, so the exact seats are
// worked out the same way every time: a fixed scatter of small parties per match and category.
const presoldCache = new Map();
export function presoldSeats(matchId, cat) {
  if (!cat.seated || !cat.presold) return new Set();
  const key = `${matchId}:${cat.id}:${cat.presold}:${cat.total}`;
  if (presoldCache.has(key)) return presoldCache.get(key);
  const rows = Math.ceil(cat.total / cat.row_size);
  let seed = (matchId * 2654435761 + cat.id.charCodeAt(0) * 40503 + cat.id.length * 977) >>> 0;
  const rand = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // Sample sales are scattered over the whole category as small parties (1 to 4 seats side by side),
  // with only a mild lean towards the front rows, so no part of a block looks bought up in one lump.
  const set = new Set(), want = Math.min(cat.presold, cat.total), size = cat.row_size;
  for (let guard = 0; set.size < want && guard < want * 40; guard++) {
    const row = Math.min(rows - 1, Math.floor(Math.pow(rand(), 1.25) * rows));
    const party = Math.min(want - set.size, 1 + Math.floor(rand() * rand() * 4)), start = Math.floor(rand() * (size - party + 1));
    const seats = Array.from({ length: party }, (_, k) => row * size + start + k);
    // keep parties apart: skip if any seat or its neighbour is already sold, or the party would straddle two blocks
    if (Math.floor(start / 25) !== Math.floor((start + party - 1) / 25)) continue;
    if (seats.some((x) => x >= cat.total || set.has(x)) || set.has(seats[0] - 1) || set.has(seats[party - 1] + 1)) continue;
    for (const x of seats) set.add(x);
  }
  presoldCache.set(key, set);
  return set;
}

/** Every seat that cannot be picked right now: sold before launch, confirmed, or held by someone. */
export async function unavailableSeats(matchId, cat) {
  const set = new Set(presoldSeats(matchId, cat));
  for (const i of await takenSeatIndexes(matchId, cat.id)) set.add(i);
  return set;
}

/** Lowest free seat numbers in a seated category, used when the customer did not pick exact seats. */
export async function nextSeatIndexes(matchId, cat, count) {
  if (!cat.seated) return [];
  const taken = await unavailableSeats(matchId, cat);
  const out = [];
  for (let i = 0; i < cat.total && out.length < count; i++) if (!taken.has(i)) out.push(i);
  return out;
}

export async function categoriesFor(matchId, { withSeats = false } = {}) {
  const taken = await takenByCategory(matchId);
  const rows = await all(`SELECT c.*, i.price, i.total, i.presold FROM ticket_inventory i JOIN ticket_categories c ON c.id = i.category_id WHERE i.match_id = ? ORDER BY c.sort`, matchId);
  const out = [];
  for (const c of rows) {
    {
      const available = Math.max(0, c.total - c.presold - (taken[c.id] || 0));
      const cat = { ...c, seated: !!c.seated, available, soldOut: available === 0, low: available > 0 && available < 50, max: Math.min(available, config.maxPerCategory) };
      if (withSeats) {
        cat.nextSeats = (await nextSeatIndexes(matchId, c, cat.max)).map((i) => seatLabel(cat, i));
        if (cat.seated) cat.taken = [...(await unavailableSeats(matchId, c))];
      }
      out.push(cat);
    }
  }
  return out;
}

/** Adds the sale state the pages need. The backend decides this; the browser only displays it. */
function decorate(m, cats) {
  const now = nowIso();
  const available = cats.reduce((s, c) => s + c.available, 0);
  const total = cats.reduce((s, c) => s + c.total, 0);
  let state = "on_sale";
  if (m.status === "cancelled") state = "cancelled";
  else if (m.kickoff_at <= now) state = "past";
  else if (m.sales_close_at <= now) state = "sales_closed";
  else if (available === 0) state = "sold_out";
  const open = cats.filter((c) => !c.soldOut);
  return {
    id: m.id, slug: m.slug, kickoffAt: m.kickoff_at, salesCloseAt: m.sales_close_at, venue: m.venue, description: m.description,
    competition: m.competition, competitionShort: m.competition_short, featured: !!m.featured,
    home: { name: m.home_name, short: m.home_short, color: m.home_color }, away: { name: m.away_name, short: m.away_short, color: m.away_color },
    title: `${m.home_name} vs ${m.away_name}`,
    state, bookable: state === "on_sale",
    sellingFast: state === "on_sale" && (cats.some((c) => c.low) || available / total < 0.15),
    fromPrice: open.length ? Math.min(...open.map((c) => c.price)) : null, available,
  };
}

export async function listUpcomingMatches({ competition, page = 1, pageSize = 6 } = {}) {
  const now = nowIso();
  let rows = await all(`${MATCH_SQL} WHERE m.published = 1 AND m.kickoff_at > ? ORDER BY m.kickoff_at ASC`, now);
  if (competition) rows = rows.filter((m) => m.competition_short === competition);
  const totalCount = rows.length;
  const pages = Math.max(1, Math.ceil(totalCount / pageSize));
  const p = Math.min(Math.max(1, page), pages);
  const matches = await Promise.all(rows.slice((p - 1) * pageSize, p * pageSize).map(async (m) => decorate(m, await categoriesFor(m.id))));
  return { matches, page: p, pages, total: totalCount };
}

export async function featuredMatch() {
  const now = nowIso();
  const rows = await all(`${MATCH_SQL} WHERE m.published = 1 AND m.status = 'scheduled' AND m.kickoff_at > ? ORDER BY m.featured DESC, m.kickoff_at ASC`, now);
  for (const m of rows) { const d = decorate(m, await categoriesFor(m.id)); if (d.bookable) return d; }
  return null;
}

export async function getMatch(slug, opts) {
  const m = await get(`${MATCH_SQL} WHERE m.slug = ? AND m.published = 1`, slug);
  if (!m) return null;
  const categories = await categoriesFor(m.id, opts);
  return { ...decorate(m, categories), categories };
}

export async function getMatchById(id) {
  const m = await get(`${MATCH_SQL} WHERE m.id = ?`, id);
  return m ? decorate(m, await categoriesFor(m.id)) : null;
}

export const listCompetitions = () => all("SELECT id, name, short FROM competitions ORDER BY id");
export const listTeams = () => all("SELECT id, name, short, color, logo_url FROM teams ORDER BY name");
export const listCategories = async () => (await all("SELECT * FROM ticket_categories ORDER BY sort")).map((c) => ({ ...c, seated: !!c.seated }));
/** Typical price and capacity per category, for the Tickets and About pages. */
export function categoryOverview() {
  return all(`SELECT c.id, c.name, c.description, c.color, c.seated, MIN(i.price) price, MAX(i.total) total FROM ticket_categories c JOIN ticket_inventory i ON i.category_id = c.id GROUP BY c.id ORDER BY c.sort`);
}
