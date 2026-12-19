"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import StadiumMap, { BLOCKS, FILL, freeInBlock, mineInBlock } from "./StadiumMap";
import SeatPicker from "./SeatPicker";
import TicketCountDialog from "./TicketCountDialog";
import Icon from "./Icon";
import { Row, Total } from "./booking";
import { readCart, writeCart } from "@/lib/cart";
import { money, seatLabel } from "@/lib/format";

const MAX_TICKETS = 10; // most seats in one booking
const PLUS = 8;         // the last pop-up choice is "8+": eight or more, up to MAX_TICKETS

export default function SeatSelector({ match, fee, gateOpening, salesClose }) {
  const router = useRouter();
  const cats = match.categories;
  const [seats, setSeats] = useState({}); // { categoryId: [seat indexes] }
  const [open, setOpen] = useState(null); // the block shown in the seat picker
  const [hot, setHot] = useState(null);
  const [note, setNote] = useState(null);
  const [want, setWant] = useState(null);     // how many tickets the customer asked for in the pop-up
  const [asking, setAsking] = useState(false); // the "How many tickets?" pop-up is open

  // Restore a basket already started for this match, dropping seats that have since been taken.
  useEffect(() => {
    const c = readCart();
    if (c.slug !== match.slug) { setAsking(true); return; }
    const kept = cats.reduce((n, k) => { const gone = new Set(k.taken || []); return n + (c.seats?.[k.id] || []).filter((i) => !gone.has(i)).length; }, 0);
    const n = Math.max(Number(c.want) || 0, kept);
    if (n > 0) setWant(Math.min(n, PLUS)); else setAsking(true);
    setSeats(Object.fromEntries(cats.map((k) => { const gone = new Set(k.taken || []); return [k.id, (c.seats?.[k.id] || []).filter((i) => !gone.has(i))]; })));
  }, [match.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 3500); return () => clearTimeout(t); }, [note]);

  const openCat = open && cats.find((c) => c.id === BLOCKS.find((b) => b.key === open).cat);
  // Open the seat picker on a block of this category: one already used, else the one with most free seats.
  const show = (id) => {
    const c = cats.find((x) => x.id === id); if (!c || c.soldOut) return;
    const blocks = BLOCKS.filter((b) => b.cat === id), used = blocks.find((b) => mineInBlock(b, c, seats[id]) > 0);
    setOpen((used || [...blocks].sort((a, b) => freeInBlock(b, c) - freeInBlock(a, c))[0]).key);
  };
  const plus = want === PLUS, cap = plus ? MAX_TICKETS : want; // "8+" lets you pick 8 to 10 seats
  const total = Object.values(seats).reduce((n, a) => n + a.length, 0);
  // The answer from the pop-up. Asking for fewer tickets than are already chosen drops the newest seats.
  const chooseCount = (n) => {
    setWant(n); setAsking(false);
    const most = n === PLUS ? MAX_TICKETS : n;
    if (total > most) { let spare = total - most; const next = {}; for (const k of [...cats].reverse()) { const a = seats[k.id] || []; const cut = Math.min(spare, a.length); next[k.id] = a.slice(0, a.length - cut); spare -= cut; } setSeats(next); }
  };
  const toggleSeat = (id, idx) => {
    const c = cats.find((x) => x.id === id), mine = seats[id] || [];
    if (mine.includes(idx)) { setSeats({ ...seats, [id]: mine.filter((i) => i !== idx) }); return; }
    if (total >= cap) { setNote(plus ? `You can choose up to ${MAX_TICKETS} seats in one booking.` : `You asked for ${want} ${want === 1 ? "ticket" : "tickets"} and have chosen ${want === 1 ? "it" : "them all"}. Remove a seat, or change the number of tickets.`); return; }
    if (mine.length >= c.max) { setNote(c.max < 10 ? `Only ${c.max} ${c.name} seats are left.` : `You can choose up to ${c.max} ${c.name} seats in one booking.`); return; }
    setSeats({ ...seats, [id]: [...mine, idx] });
  };

  const lines = useMemo(() => cats.map((c) => { const mine = [...(seats[c.id] || [])].sort((a, b) => a - b); return { ...c, qty: mine.length, mine, lineTotal: mine.length * c.price }; }).filter((l) => l.qty > 0), [cats, seats]);
  const count = lines.reduce((s, l) => s + l.qty, 0), subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  function next() {
    const prev = readCart();
    writeCart({ ...(prev.slug === match.slug ? prev : { names: [], email: "", phone: "" }), slug: match.slug, want, qty: Object.fromEntries(lines.map((l) => [l.id, l.qty])), seats: Object.fromEntries(lines.map((l) => [l.id, l.mine])) });
    router.push("/booking/details");
  }

  const left = Math.max(0, (want || 0) - count), wantLabel = plus ? `${PLUS}+` : want;
  const countChip = want && (
    <button type="button" onClick={() => setAsking(true)} className="flex min-h-[42px] items-center gap-2 rounded-full bg-mint px-4 text-[14px] font-semibold text-navy transition-colors hover:bg-line">
      <Icon name="ticket" size={18} color="#087A45" />{wantLabel} {want === 1 ? "ticket" : "tickets"}<span className="text-pitch">Change</span>
    </button>
  );

  return (
    <>
      {asking && <TicketCountDialog match={match} plus={PLUS} max={MAX_TICKETS} current={want} fromPrice={money(match.fromPrice)} onPick={chooseCount} onClose={want ? () => setAsking(false) : null} />}
      <section className="wrap-wide flex flex-wrap items-start gap-x-10 gap-y-8 pt-9">
        <div className="relative flex min-w-0 flex-[999_1_620px] flex-col gap-5">
          {open ? (
            <SeatPicker blockKey={open} cat={openCat} mine={seats[openCat.id] || []} onToggle={(idx) => toggleSeat(openCat.id, idx)} onBlock={setOpen} onBack={() => setOpen(null)} />
          ) : (
            <div className="rise flex flex-col gap-5">
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                <div><h2 className="text-[26px] font-bold leading-tight text-navy">Choose your seats</h2><p className="text-[14px] text-muted" aria-live="polite">{!want ? "First tell us how many tickets you need." : left === 0 ? (plus ? `${count} seats chosen. ${count < MAX_TICKETS ? `You can add up to ${MAX_TICKETS - count} more, or continue.` : "Continue when you are ready."}` : `All ${want} ${want === 1 ? "seat is" : "seats are"} chosen. Continue when you are ready.`) : `Click a block on the stadium, then pick ${count ? `${left} more ${left === 1 ? "seat" : "seats"}` : `your ${plus ? `${PLUS} or more` : want} ${want === 1 ? "seat" : "seats"}`}.`}</p></div>
                {countChip}
                <Link href={`/matches/${match.slug}`} className="link flex items-center gap-1.5 text-[13px]"><Icon name="back" size={16} />Match details</Link>
              </div>
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {cats.map((c) => {
                  const n = (seats[c.id] || []).length;
                  return (
                    <button key={c.id} type="button" disabled={c.soldOut} onClick={() => show(c.id)} onMouseEnter={() => !c.soldOut && setHot(c.id)} onMouseLeave={() => setHot(null)} onFocus={() => !c.soldOut && setHot(c.id)} onBlur={() => setHot(null)}
                      className={`flex flex-col gap-0.5 rounded-2xl px-4 py-3 text-left transition-colors duration-200 ${c.soldOut ? "cursor-not-allowed bg-line text-[#5B6675]" : n ? "bg-mint" : "bg-panel hover:bg-line"}`}>
                      <span className="flex items-center gap-2 text-[15px] font-bold"><i aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded" style={{ background: c.soldOut ? "#9AA3AB" : FILL[c.id] }} />{c.name}</span>
                      <span className="text-[17px] font-bold text-navy">{money(c.price)}</span>
                      <span className={`text-[13px] font-medium ${n ? "text-pitch" : !c.soldOut && c.low ? "text-warn-ink" : "text-muted"}`}>{c.soldOut ? "Sold out" : n ? `${n} selected · change →` : `${c.low ? "Only " : ""}${c.available.toLocaleString("en-US")} ${c.low ? "left" : "free"}`}</span>
                    </button>
                  );
                })}
              </div>
              <StadiumMap cats={cats} picked={seats} highlight={hot} onBlock={setOpen} />
              <p className="text-center text-[13px] text-muted">V = VIP · C = Covered Main Stand · G = General Admission · P = Group Section. Each block has 250 numbered seats.</p>
            </div>
          )}
          {note && <div role="alert" className="rise sticky bottom-3 z-10 rounded-xl bg-warn px-4 py-2.5 text-center text-[13px] font-semibold text-warn-ink">{note}</div>}
        </div>

        {/* Basket */}
        <aside className="card flex flex-[1_1_320px] flex-col gap-3 !p-6 lg:sticky lg:top-[100px]">
          <div className="flex items-center justify-between gap-2.5">
            <h2 className="text-[23px] font-bold text-navy">Your Tickets</h2>
            <button type="button" onClick={() => setSeats({})} disabled={!count} className="flex min-h-11 items-center gap-1.5 text-[14px] font-semibold text-pitch disabled:opacity-40"><Icon name="trash" size={18} />Clear All</button>
          </div>
          {!count && <p className="rounded-[14px] bg-white p-5 text-center text-[13px] text-muted">{want ? `No seats yet. Choose a block on the stadium to pick your ${plus ? `${PLUS} or more` : want} ${want === 1 ? "seat" : "seats"}.` : "Tell us how many tickets you need to start."}</p>}
          {lines.map((l) => (
            <div key={l.id} className="rise flex flex-col gap-2.5 rounded-[14px] bg-white p-3.5">
              <div className="flex items-center justify-between gap-2 text-[16px] font-bold">
                <span className="flex items-center gap-2"><i aria-hidden="true" className="h-3 w-3 rounded" style={{ background: FILL[l.id] }} />{l.name}</span>
                <button type="button" aria-label={`Remove all ${l.name} tickets`} onClick={() => setSeats({ ...seats, [l.id]: [] })} className="-my-2 -mr-2 flex h-10 w-10 items-center justify-center text-muted hover:text-danger-ink"><Icon name="close" size={18} /></button>
              </div>
              <ul className="flex flex-wrap gap-1.5">
                {l.mine.map((i) => (
                  <li key={i} className="pop flex items-center gap-1 rounded-full bg-navy py-1 pl-3 pr-1 text-[12px] font-semibold text-white">
                    {seatLabel(l, i).replace("Row ", "").replace("Seat ", "")}
                    <button type="button" aria-label={`Remove ${seatLabel(l, i)}`} onClick={() => toggleSeat(l.id, i)} className="flex h-6 w-6 items-center justify-center rounded-full text-eagle hover:bg-white/15"><Icon name="close" size={12} stroke={3} /></button>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between gap-2.5">
                <button type="button" onClick={() => show(l.id)} className="link min-h-9 text-[13px]">+ Add or change seats</button>
                <span className="whitespace-nowrap text-[14px] text-muted">{l.qty} × {money(l.price)} <strong className="ml-1 text-[16px] text-ink">{money(l.lineTotal)}</strong></span>
              </div>
            </div>
          ))}
          <div className="flex flex-col gap-2 pt-1.5 text-[15px]">
            <Row k={`Subtotal (${count} ${count === 1 ? "Ticket" : "Tickets"})`} v={money(subtotal)} />
            <Row k={<span className="flex items-center gap-2">Booking Fee <span title={`${money(fee)} per ticket`} className="flex text-muted"><Icon name="info" size={16} /></span></span>} v={money(count * fee)} />
          </div>
          <Total k="Total" v={money(subtotal + count * fee)} />
          {want && <div className="flex items-center justify-between gap-3 text-[14px]"><span className="font-semibold text-navy">{plus && count >= PLUS ? `${count} seats chosen` : `${count} of ${wantLabel} ${want === 1 ? "seat" : "seats"} chosen`}</span><span className="flex h-2 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true"><span className="h-full rounded-full bg-pitch transition-[width] duration-300" style={{ width: `${Math.min(1, count / want) * 100}%` }} /></span></div>}
          <button type="button" onClick={next} disabled={!want || count < want || count > cap} className="btn btn-green btn-lg btn-block">{want && left > 0 ? <>Choose {left} more {left === 1 ? "seat" : "seats"}</> : <><Icon name="lock" size={20} />Continue to Ticket Details <Icon name="arrow" /></>}</button>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] leading-tight">
            {[["shield", "Secure", "Payment"], ["ticket", "Instant", "Confirmation"], ["qr", "Digital", "Ticket (QR)"]].map(([i, a, b]) => <span key={a} className="flex items-center gap-1.5"><Icon name={i} size={24} stroke={1.6} color="#087A45" /><span>{a}<br />{b}</span></span>)}
          </div>
        </aside>
      </section>

      <section className="wrap-wide flex flex-wrap gap-6 pb-24 pt-10 xl:gap-7">
        <div className="card flex-[2_1_480px]"><h2 className="mb-2.5 text-[21px] font-bold text-navy">About this match</h2><p className="text-[14px] leading-relaxed text-muted">{match.description}</p></div>
        <div className="card flex-[1_1_300px]"><h2 className="mb-2.5 text-[21px] font-bold text-navy">Good to know</h2>
          <ul className="list-disc pl-5 text-[14px] leading-[1.7] text-muted"><li>Gates open: {gateOpening}</li><li>Online sales close: {salesClose}</li><li>Every seat is numbered: you sit in the seats you pick. Row A is the front row.</li><li>You can choose up to 10 seats per category in one booking.</li><li>Your seats are held for you once you reach payment.</li></ul>
        </div>
      </section>
    </>
  );
}
