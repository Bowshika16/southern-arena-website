import path from "node:path";

const num = (v, d) => (v !== undefined && v !== "" && !Number.isNaN(Number(v)) ? Number(v) : d);

// The local database file. It is not used when TURSO_DATABASE_URL is set (see lib/db.js). On Vercel only /tmp
// can be written to and it is not shared between pages, so Vercel needs the Turso database to work properly.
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
  /**
   * Demo without a shared database (Vercel with no TURSO_DATABASE_URL, or DEMO_STATELESS=on): every page and API
   * route has its own temporary copy of the sample data, so the signed-in person and their latest booking
   * travel in signed cookies instead (see lib/demo.js). Not for real sales.
   */
  statelessDemo: process.env.DEMO_STATELESS === "on" || (Boolean(process.env.VERCEL) && !process.env.TURSO_DATABASE_URL && process.env.DEMO_STATELESS !== "off"),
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
