// Shared by server and browser code. No Node-only imports here.
const TZ = "Africa/Freetown";

export const money = (n) => "SLE " + Number(n || 0).toLocaleString("en-US");

const fmt = (opts) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...opts });
export const dateLong = (iso) => fmt({ weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
export const timeShort = (iso) => fmt({ hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).toUpperCase();
export const dateTime = (iso) => `${fmt({ day: "numeric", month: "short", year: "numeric" }).format(new Date(iso))}, ${timeShort(iso)}`;
export const dateParts = (iso) => {
  const d = new Date(iso);
  return {
    dow: fmt({ weekday: "short" }).format(d).toUpperCase(),
    day: fmt({ day: "numeric" }).format(d),
    mon: fmt({ month: "short" }).format(d).toUpperCase(),
  };
};

export function rowName(i) {
  let s = "";
  i += 1;
  while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); }
  return s;
}

/** Seat label for one ticket. Unnumbered categories get a section label. */
export function seatLabel(cat, idx) {
  if (!cat.seated || idx === null || idx === undefined) return cat.id === "ga" ? "Open seating" : cat.name;
  return `Row ${rowName(Math.floor(idx / cat.row_size))} · Seat ${(idx % cat.row_size) + 1}`;
}

/** "Row A · Seats 12, 13" from a list of single-seat labels. */
export function summariseSeats(labels) {
  if (!labels || !labels.length) return "";
  const parsed = labels.map((l) => /^Row (\w+) · Seat (\d+)$/.exec(l));
  if (parsed.some((p) => !p)) return labels[0];
  const rows = new Map();
  for (const p of parsed) { if (!rows.has(p[1])) rows.set(p[1], []); rows.get(p[1]).push(Number(p[2])); }
  return [...rows.entries()].map(([r, ns]) => {
    ns.sort((a, b) => a - b);
    const run = ns.length > 4 && ns[ns.length - 1] - ns[0] === ns.length - 1;
    return `Row ${r} · ${ns.length === 1 ? "Seat" : "Seats"} ${run ? `${ns[0]}–${ns[ns.length - 1]}` : ns.join(", ")}`;
  }).join("; ");
}

export const STATUS_LABEL = {
  pending_payment: "Awaiting payment",
  payment_pending: "Payment pending",
  confirmed: "Paid · Confirmed",
  expired: "Hold expired",
  failed: "Payment failed",
  cancelled: "Cancelled",
  refund_due: "Refund due",
};
