import bcrypt from "bcryptjs";
import crypto from "node:crypto";

/**
 * Initial data, loaded once into an empty database, as a list of [sql, args] statements. In production this is replaced by the
 * stadium's own fixtures, prices and allocations (or by the future admin portal).
 * Fixtures, prices and availability below are samples and need stadium approval.
 */
export function seedStatements() {
  const now = new Date().toISOString();
  // Statements run in order inside one transaction. Ids are given explicitly so nothing depends on
  // reading back an inserted id. The first row marks the database as filled and stops a second fill.
  const out = [["INSERT INTO meta (key, value) VALUES ('seeded', ?)", [now]]];
  const add = (sql, ...args) => out.push([sql, args]);

  const T = {};
  [["Bo Rangers", "BR", "#0072CE"], ["East End Lions", "EL", "#087A45"], ["Kamboi FC", "KF", "#171717"],
    ["Mile 91 FC", "M91", "#9A6B00"], ["Central Parade", "CP", "#B3261E"]].forEach(([name, short, color], i) => {
    T[name] = i + 1;
    add("INSERT INTO teams (id, name, short, color) VALUES (?,?,?,?)", i + 1, name, short, color);
  });

  const C = { pl: 1, fa: 2 };
  add("INSERT INTO competitions (id, name, short) VALUES (?,?,?)", 1, "Sierra Leone Premier League", "Premier League");
  add("INSERT INTO competitions (id, name, short) VALUES (?,?,?)", 2, "Sierra Leone FA Cup", "FA Cup");

  const CAT = "INSERT INTO ticket_categories (id, name, description, color, seated, row_size, sort) VALUES (?,?,?,?,?,?,?)";
  add(CAT, "vip", "VIP", "Best view and premium seating on the halfway line", "#FFD900", 1, 50, 1);
  add(CAT, "cov", "Covered Main Stand", "Reserved, weather-protected seating under the roof", "#0072CE", 1, 150, 2);
  add(CAT, "ga", "General Admission", "Numbered seats behind each goal and opposite the main stand", "#087A45", 1, 350, 3);
  add(CAT, "grp", "Group Section", "For clubs, schools and organisations, seated together", "#0E7C86", 1, 50, 4);

  const closeH = Number(process.env.SALES_CLOSE_HOURS_BEFORE_KICKOFF || 2);
  const PRICE = { vip: 500, cov: 300, ga: 100, grp: 900 };
  const TOTAL = { vip: 500, cov: 1500, ga: 3500, grp: 500 };

  let matchId = 0;
  function addMatch(home, away, c, kickoff, opts = {}) {
    const slug = `${home}-vs-${away}-${kickoff.slice(0, 10)}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const close = new Date(new Date(kickoff).getTime() - closeH * 3600000).toISOString();
    const desc = opts.desc || `${home} host ${away} at Southern Arena Stadium in Bo. Book online and get a separate QR ticket for every ticket you buy.`;
    const id = ++matchId;
    add("INSERT INTO matches (id, slug, home_team_id, away_team_id, competition_id, kickoff_at, sales_close_at, venue, description, status, published, featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
      id, slug, T[home], T[away], c, kickoff, close, "Southern Arena Stadium, Bo", desc, opts.status || "scheduled", opts.published === false ? 0 : 1, opts.featured ? 1 : 0);
    const pre = opts.presold || {};
    for (const k of Object.keys(PRICE)) add("INSERT INTO ticket_inventory (match_id, category_id, price, total, presold) VALUES (?,?,?,?,?)", id, k, PRICE[k], TOTAL[k], pre[k] === "all" ? TOTAL[k] : pre[k] || 0);
    return id;
  }

  // Kickoff times are in Sierra Leone time, which is GMT.
  const past = addMatch("Bo Rangers", "Kamboi FC", C.pl, "2026-12-05T16:00:00.000Z", { presold: { vip: 300, cov: 900, ga: 2100, grp: 200 } });
  const feat = addMatch("Bo Rangers", "East End Lions", C.pl, "2027-01-23T16:00:00.000Z", { featured: true, presold: { vip: 462, cov: 80, ga: 120, grp: "all" },
    desc: "Bo Rangers host East End Lions in the Sierra Leone Premier League at Southern Arena Stadium. Book online and get a separate QR ticket for every ticket you buy." });
  addMatch("Kamboi FC", "Mile 91 FC", C.fa, "2027-01-30T15:30:00.000Z", { presold: { vip: 470, cov: 600, ga: 900, grp: 100 } });
  addMatch("Bo Rangers", "Central Parade", C.pl, "2027-02-06T16:00:00.000Z", { presold: { vip: 40, cov: 120, ga: 300 } });
  addMatch("Bo Rangers", "Kamboi FC", C.fa, "2027-02-10T16:00:00.000Z", { presold: { vip: "all", cov: "all", ga: "all", grp: "all" } });
  addMatch("Mile 91 FC", "East End Lions", C.pl, "2027-02-13T16:00:00.000Z", { status: "cancelled" });
  addMatch("Bo Rangers", "Mile 91 FC", C.pl, "2027-02-20T16:00:00.000Z");
  addMatch("Kamboi FC", "Central Parade", C.pl, "2027-02-27T16:00:00.000Z");
  addMatch("East End Lions", "Central Parade", C.fa, "2027-03-06T15:30:00.000Z");
  addMatch("Bo Rangers", "East End Lions", C.fa, "2027-03-13T16:00:00.000Z", { published: false });

  // A demo customer with one attended booking, so booking history has something to show.
  // Sign-in details are in README.md.
  const BOOKING = "INSERT INTO bookings (id, reference, user_id, match_id, status, subtotal, fees, tax, total, hold_expires_at, contact_email, contact_phone, created_at, confirmed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
  const ITEM = "INSERT INTO booking_items (id, booking_id, category_id, unit_price, seat_index, seat_label, holder_name) VALUES (?,?,?,?,?,?,?)";
  const PAYMENT = "INSERT INTO payments (booking_id, provider, method, provider_ref, status, amount, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)";
  const TICKET = "INSERT INTO tickets (booking_id, booking_item_id, ticket_number, qr_token, status, issued_at, used_at) VALUES (?,?,?,?,?,?,?)";
  const token = () => crypto.randomBytes(24).toString("base64url");

  add("INSERT INTO users (id, name, email, phone, password_hash, email_verified, created_at) VALUES (?,?,?,?,?,1,?)",
    1, "Aminata Kamara", "demo@southernarena.test", "+232 76 000 222", bcrypt.hashSync("Demo-Stadium-2027", 10), now);
  add(BOOKING, 1, "SA-26-9D3W5L", 1, past, "confirmed", 300, 25, 0, 325, "2026-11-28T18:51:00.000Z", "demo@southernarena.test", "+232 76 000 222", "2026-11-28T18:41:00.000Z", "2026-11-28T18:43:00.000Z");
  add(ITEM, 1, 1, "cov", 300, 925, "Row G · Seat 26", "Aminata Kamara");
  add(PAYMENT, 1, "sandbox", "mobile_money", "TXN-58204417", "succeeded", 325, "2026-11-28T18:42:00.000Z", "2026-11-28T18:43:00.000Z");
  add(TICKET, 1, 1, "SAT-7F3K-92QD-X1", token(), "used", "2026-11-28T18:43:00.000Z", "2026-12-05T15:12:00.000Z");

  // ...and one upcoming booking with two valid QR tickets.
  add(BOOKING, 2, "SA-26-K7M2QX", 1, feat, "confirmed", 1000, 50, 0, 1050, "2026-12-15T10:20:00.000Z", "demo@southernarena.test", "+232 76 000 222", "2026-12-15T10:10:00.000Z", "2026-12-15T10:12:00.000Z");
  add(PAYMENT, 2, "sandbox", "mobile_money", "TXN-66310925", "succeeded", 1050, "2026-12-15T10:11:00.000Z", "2026-12-15T10:12:00.000Z");
  [[174, "Row D · Seat 25", "Aminata Kamara", "SAT-4HXP-M2KD-7Q"], [175, "Row D · Seat 26", "Ibrahim Kamara", "SAT-9TQW-C5LB-2N"]].forEach(([idx, label, holder, num], i) => {
    add(ITEM, 2 + i, 2, "vip", 500, idx, label, holder);
    add(TICKET, 2, 2 + i, num, token(), "valid", "2026-12-15T10:12:00.000Z", null);
  });

  return out;
}
