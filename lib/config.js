import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const num = (v, d) => (v !== undefined && v !== "" && !Number.isNaN(Number(v)) ? Number(v) : d);

// On Vercel only /tmp can be written to, and it is temporary: the sample database is rebuilt whenever a
// new server instance starts. That is fine for a demo link; a real launch needs a hosted database.
const DB_FILE = process.env.DATABASE_PATH || (process.env.VERCEL ? "/tmp/southern-arena/southern-arena.db" : "./data/southern-arena.db");
export const DATA_DIR = path.dirname(path.resolve(/*turbopackIgnore: true*/ DB_FILE));
export const DB_PATH = path.resolve(/*turbopackIgnore: true*/ DB_FILE);

export const config = {
  baseUrl: (process.env.BASE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, ""),
  holdMinutes: num(process.env.HOLD_MINUTES, 10),
  pendingGraceMinutes: num(process.env.PENDING_GRACE_MINUTES, 30),
  bookingFee: num(process.env.BOOKING_FEE_PER_TICKET, 25),
  taxRatePercent: num(process.env.TAX_RATE_PERCENT, 0),
  maxPerCategory: num(process.env.MAX_TICKETS_PER_CATEGORY, 10),
  salesCloseHours: num(process.env.SALES_CLOSE_HOURS_BEFORE_KICKOFF, 2),
  smtpConfigured: Boolean(process.env.SMTP_HOST),
  currency: "SLE",
  // TEST MODE: any email signs in without a password or verification. Set TEST_LOGIN=off before launch.
  testLogin: process.env.TEST_LOGIN !== "off",
  /** Show a sample confirmation page between sign-in and payment. Set CONFIRMATION_PREVIEW=off to go straight to payment. */
  confirmationPreview: process.env.CONFIRMATION_PREVIEW !== "off",
};

// Sample contact details for testing. Replace with the stadium-approved ones through the environment.
export const stadium = {
  name: "Southern Arena Stadium",
  location: "Bo, Sierra Leone",
  capacity: 6000,
  supportEmail: process.env.SUPPORT_EMAIL || "tickets@southernarena.example",
  supportPhone: process.env.SUPPORT_PHONE || "+232 76 000 111",
  supportHours: process.env.SUPPORT_HOURS || "Monday to Saturday, 9:00 AM to 6:00 PM",
  address: process.env.STADIUM_ADDRESS || "Stadium Road",
  gateOpening: process.env.GATE_OPENING || "2 hours before kickoff",
};

let cached;
/** Secrets come from the environment; otherwise they are generated once and kept in data/.secrets.json. */
export function secrets() {
  if (cached) return cached;
  const file = path.join(DATA_DIR, ".secrets.json");
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  const pick = (env, key) => process.env[env] || saved[key] || (saved[key] = crypto.randomBytes(32).toString("hex"));
  cached = {
    auth: pick("AUTH_SECRET", "auth"),
    webhook: pick("PAYMENT_WEBHOOK_SECRET", "webhook"),
    gate: pick("GATE_API_KEY", "gate"),
  };
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(file, JSON.stringify(saved, null, 2), { mode: 0o600 }); } catch {}
  return cached;
}
