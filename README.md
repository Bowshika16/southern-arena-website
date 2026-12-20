# Southern Arena Stadium · Customer website (MVP)

Ticket booking website for Southern Arena Stadium, Bo, Sierra Leone, built from the Customer Website MVP SRS v1.
Next.js (App Router) with a built-in SQLite database, so it runs with no other services.

## Run it

Needs Node.js 22.5 or newer (uses the built-in `node:sqlite`).

```bash
npm install
npm run dev          # http://localhost:3000, for development
# or
npm run build && npm start
```

The database is created and filled with sample fixtures on first start, in `data/southern-arena.db`.
Delete that file to start again from a clean sample set.

Copy `.env.example` to `.env.local` to change settings. Nothing is required for a local demo.

## Test-mode sign-in (on by default)

For testing the booking and payment flow, **any email address signs in** on the Sign In tab: no password
and no verification code. A new email gets a ready-made account. This is controlled by `TEST_LOGIN`
in `lib/config.js`. **Set `TEST_LOGIN=off` in `.env.local` before launch**; real password and
verification checks then apply.

## Demo sign-in

A sample customer with one upcoming booking (two QR tickets) and one past booking is seeded (see `lib/seed.js`):

- Email: `demo@southernarena.test`
- Password: `Demo-Stadium-2027`

Change or remove this account before going live. You can also register a new account; without an
email service connected, the verification code and the password-reset link are shown on screen
("demo mode") and every email is saved in the `outbox` table.

## The customer journey

Home → Matches → Match details → Select seats (seat map) → Ticket details → Booking summary →
Sign in / Register (→ verify) → Payment → Confirmation with QR tickets → My Account.

| Page | Path |
| --- | --- |
| Home | `/` |
| Matches (filter, pagination, empty state) | `/matches` |
| Match details | `/matches/[slug]` |
| Select seats | `/matches/[slug]/seats` |
| Ticket details, booking summary | `/booking/details`, `/booking/summary` |
| Sign in, register, forgot password | `/signin` |
| Verify code, set new password | `/verify`, `/reset-password` |
| Payment, payment status (pending, failed, expired) | `/checkout/[ref]`, `/checkout/[ref]/status` |
| Confirmation and tickets | `/bookings/[ref]/confirmation` |
| My Account, booking details | `/account`, `/bookings/[ref]` |
| Tickets, About Us, Contact Us (FAQ, refund policy), Seating plan | `/tickets`, `/about`, `/contact`, `/seating-plan` |

## How the rules in the SRS are enforced

- **Prices, fees, totals and availability** are calculated on the server (`lib/bookings.js`). The browser only sends the match and quantities.
- **Ticket hold**: creating a booking reserves the tickets for `HOLD_MINUTES` (default 10). Expired holds are released automatically.
- **Pick your own seats**: on Select Seats you first choose a stand on the stadium map (`components/StadiumMap.jsx`), then seats in every category are chosen one by one in a large seat grid (`components/SeatPicker.jsx`) and sent as `seats: { vip: [..], cov: [..] }` with the booking. The server refuses any seat that is already sold or held (`seat_taken`). All four categories have numbered seats.
- **No overselling**: stock is checked and reserved inside one database transaction.
- **A booking is confirmed only by a verified payment notification** (`handleProviderEvent`). The signature and amount are checked, and repeated notifications are ignored, so tickets are never issued twice.
- **Pending payments** keep the tickets held (`PENDING_GRACE_MINUTES`) and the customer is told not to pay again.
- **QR tickets** carry only a random token (`SA1:<token>`), no personal data. One ticket per seat, with a PDF download.
- **One entry per ticket**: `POST /api/gate/scan` accepts a ticket once and refuses it afterwards.
- Passwords are hashed with bcrypt, sessions are signed HTTP-only cookies, forms are rate limited, write requests from other sites are refused, and security headers are set in `next.config.mjs`. Sensitive actions are written to `audit_log`.

## Payments: sandbox now, real gateway later

No merchant account is connected yet, so payment goes to a built-in **test provider page**
(`/sandbox-pay/...`) where you can approve, decline, or leave the payment pending. No money moves.

To go live with a mobile money or card gateway:

1. In `initiatePayment` (`lib/bookings.js`), call the gateway to create the payment and return its hosted payment page as `redirectUrl`.
2. Point the gateway's webhook at `POST /api/payments/webhook` and adapt the signature check and field names in `handleProviderEvent` to the gateway's format. Set `PAYMENT_WEBHOOK_SECRET`.
3. Delete `app/sandbox-pay` and `app/api/sandbox`.

## API

| Group | Endpoints |
| --- | --- |
| Authentication | `POST /api/auth/register`, `login`, `logout`, `verify`, `resend`, `forgot`, `reset`; `GET /api/auth/me` |
| Customer | `GET`, `PATCH /api/customer` |
| Matches | `GET /api/matches`, `GET /api/matches/[slug]`, `GET /api/teams`, `GET /api/competitions` |
| Bookings | `GET`, `POST /api/bookings`, `GET /api/bookings/[ref]`, `POST /api/bookings/[ref]/pay`, `GET /api/bookings/[ref]/pdf` |
| Payments | `POST /api/payments/webhook` (header `x-signature`: HMAC-SHA256 of the raw body) |
| Gate | `POST /api/gate/scan` (header `x-gate-key`, body `{ "token": "SA1:...", "gate": "Gate A" }`) |
| Support | `POST /api/contact` |

Generated secrets (session, webhook, gate key) are stored in `data/.secrets.json` unless set in the environment.

## Hosting on Vercel

**Demo, no database needed.** On Vercel without `TURSO_DATABASE_URL` the site runs in a demo mode: any email and password sign in, and the signed-in person and their latest booking are carried in signed cookies, so the whole journey (seats → sign in → sample confirmation → payment → tickets) works for showing the site. Limits: only each visitor's latest booking is kept, seats booked by other visitors are not shared, the data resets by itself, and the signing keys are derived from the site address. It is for demonstrations only, not for real sales.

**Real use on Vercel needs a hosted database:**


By default the site keeps its data in a file (`data/southern-arena.db`). Vercel keeps no disk and runs pages and API routes separately, so sign-in and booking only work there with a hosted database. The site supports [Turso](https://turso.tech) (hosted SQLite) for this:

1. Create a free Turso account and a database, then copy its **database URL** (starts with `libsql://`) and create an **auth token**.
2. In Vercel: Project → Settings → Environment Variables, add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. Redeploy. On the first visit the site creates its tables and loads the sample fixtures by itself.

When `TURSO_DATABASE_URL` is set, the local file is not used. Signing secrets that are not set in the environment are generated once and kept in the database, so every server instance shares them. Without the variable (for example on your own computer) nothing changes.

## Before launch

- Turn off test-mode sign-in (`TEST_LOGIN=off`).
- Replace the sample contact details (support phone, email, hours, address, gate opening time) via `.env.local`, the sample refund policy and terms of sale in `app/contact/page.js`, and the mobile money provider list in `components/PaymentForm.jsx`.
- Replace the sample teams, fixtures, prices and stock in `lib/seed.js` with real data. There is no admin screen in this MVP (out of scope in the SRS); data is managed in the database.
- The seat map (`components/StadiumMap.jsx`) follows the real ground: a covered main stand along one touchline (VIP blocks in the centre), an open stand opposite (Group Section in the centre) and an open stand behind each goal. Block sizes, rows (A to J) and seat numbers are generated to add up to 6,000 seats; replace them with the verified seat list when available. Seats sold before launch are stored only as a count per category, so the map spreads them over fixed seats (`presoldSeats` in `lib/data.js`).
- Connect an email service (`SMTP_*`) so codes, reset links and confirmations are sent by email.
- Confirm you have the right to use the stadium photos in `public/images`.
- Deploy on a host with a persistent disk (the database is a file) or use Turso as described above, set `AUTH_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `GATE_API_KEY` and `BASE_URL`, and serve over HTTPS. For several servers or heavy traffic, move the tables to PostgreSQL (the queries in `lib/` are plain SQL).
