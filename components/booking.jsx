"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart, api } from "@/lib/cart";
import { money, summariseSeats, seatLabel } from "@/lib/format";
import Icon from "./Icon";

/** Loads the basket plus live match data, and prices the basket the same way the server will. */
export function useBooking() {
  const [cart, update] = useCart();
  const [state, setState] = useState({ loading: true, match: null, cfg: null, error: null });
  const slug = cart?.slug;
  useEffect(() => {
    if (cart === null) return;
    if (!slug) { setState({ loading: false, match: null, cfg: null, error: null }); return; }
    let live = true;
    api(`/api/matches/${slug}`).then((r) => {
      if (!live) return;
      if (!r.ok) setState({ loading: false, match: null, cfg: null, error: r.data.error || "This match could not be loaded." });
      else setState({ loading: false, match: r.data.match, cfg: r.data, error: null });
    });
    return () => { live = false; };
  }, [slug, cart === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const view = useMemo(() => {
    if (!state.match || !cart) return { lines: [], count: 0, subtotal: 0, fees: 0, tax: 0, total: 0, tickets: [] };
    const lines = state.match.categories.filter((c) => (cart.qty[c.id] || 0) > 0).map((c) => {
      // Seats picked on the map win; seats that were taken since are dropped.
      const gone = new Set(c.taken || []);
      const picked = c.seated ? (cart.seats?.[c.id] || []).filter((i) => !gone.has(i)) : [];
      const qty = picked.length ? picked.length : Math.min(cart.qty[c.id], Math.max(c.max, 0));
      const labels = !c.seated ? [] : picked.length ? [...picked].sort((a, b) => a - b).map((i) => seatLabel(c, i)) : c.nextSeats.slice(0, qty);
      return { id: c.id, name: c.name, color: c.color, price: c.price, qty, max: picked.length ? qty : c.max, seated: c.seated, picked: picked.length > 0, labels, seats: c.seated ? summariseSeats(labels) : c.id === "ga" ? "Open seating" : "Seated together", total: qty * c.price };
    }).filter((l) => l.qty > 0);
    const count = lines.reduce((s, l) => s + l.qty, 0), subtotal = lines.reduce((s, l) => s + l.total, 0);
    const fees = count * state.cfg.bookingFee, tax = Math.round(((subtotal + fees) * state.cfg.taxRatePercent) / 100);
    const tickets = lines.flatMap((l) => Array.from({ length: l.qty }, (_, i) => ({ category: l.name, color: l.color, price: l.price, seat: l.seated ? l.labels[i] : l.seats })));
    return { lines, count, subtotal, fees, tax, total: subtotal + fees + tax, tickets };
  }, [state.match, state.cfg, cart]);

  const setQty = (id, n) => update((c) => {
    const m = Math.max(0, n), mine = c.seats?.[id];
    return { qty: { ...c.qty, [id]: m }, seats: mine ? { ...c.seats, [id]: [...mine].sort((a, b) => a - b).slice(0, m) } : c.seats };
  });
  return { cart, update, setQty, ...state, ...view };
}

export function Stepper({ qty, max, onChange, name, onWhite = false }) {
  const b = "flex h-11 w-11 items-center justify-center rounded-full text-[21px] text-pitch transition-colors hover:bg-mint disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <div className={`flex items-center rounded-full ${onWhite ? "bg-panel" : "bg-white"}`}>
      <button type="button" className={b} aria-label={`Remove one ${name} ticket`} onClick={() => onChange(qty - 1)} disabled={qty <= 0}>−</button>
      <span aria-live="polite" className="min-w-[34px] text-center text-[17px] font-bold">{qty}</span>
      <button type="button" className={b} aria-label={`Add one ${name} ticket`} onClick={() => onChange(qty + 1)} disabled={qty >= max}>+</button>
    </div>
  );
}

export const Row = ({ k, v, strong }) => <div className="flex justify-between gap-4"><span>{k}</span><span className={`text-right ${strong ? "font-bold" : ""}`}>{v}</span></div>;
export const Total = ({ k, v }) => <div className="flex items-center justify-between gap-3 rounded-xl bg-mint px-4 py-3.5 text-[18px] font-bold text-pitch"><span>{k}</span><span className="whitespace-nowrap">{v}</span></div>;

export function Notice({ tone = "red", children }) {
  const c = { red: "bg-danger text-danger-ink", amber: "bg-warn text-warn-ink", green: "bg-mint text-pitch", hold: "bg-hold text-ink" }[tone];
  return <div role={tone === "red" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-[14px] font-medium ${c}`}><Icon name={tone === "green" ? "check" : tone === "hold" ? "info" : "alert"} className="mt-0.5" /><div className="min-w-0">{children}</div></div>;
}

export function EmptyBasket({ error }) {
  return (
    <section className="wrap py-20">
      <div className="card mx-auto flex max-w-[620px] flex-col items-center gap-3 text-center">
        <h1 className="h2">{error ? "This match is not available" : "Your booking is empty"}</h1>
        <p className="text-[15px] text-muted">{error || "Pick a match and choose your seats to start a booking."}</p>
        <Link href="/matches" className="btn btn-green mt-2">See upcoming matches</Link>
      </div>
    </section>
  );
}

export function Loading({ label = "Loading your booking" }) {
  return <section className="wrap py-24 text-center text-[15px] text-muted" role="status"><span className="pulse-dot mr-2 inline-block h-2.5 w-2.5 rounded-full bg-pitch" />{label}…</section>;
}

/** Small banner with the match the basket is for. */
export function MatchStrip({ match }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[20px] bg-navy px-6 py-6 text-white sm:px-8">
      <div className="min-w-[240px] flex-1"><div className="text-[12px] font-semibold text-eagle">{match.competition}</div><div className="text-[21px] font-bold leading-tight">{match.title}</div></div>
      <div className="text-[14px] leading-relaxed text-mist"><MatchWhen iso={match.kickoffAt} /><br />{match.venue}</div>
    </div>
  );
}
import { dateLong, timeShort } from "@/lib/format";
export const MatchWhen = ({ iso }) => <>{dateLong(iso)} · Kickoff {timeShort(iso)}</>;
export { money };
