"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "./Icon";
import { useBooking, Row, Total, EmptyBasket, Loading, MatchStrip, money } from "./booking";

export default function TicketDetailsForm() {
  const router = useRouter();
  const b = useBooking();
  if (b.cart === null || b.loading) return <Loading />;
  if (!b.match || !b.count) return <EmptyBasket error={b.error} />;
  const names = b.cart.names || [];
  const setName = (i, v) => b.update((c) => { const n = [...(c.names || [])]; n[i] = v; return { names: n }; });

  return (
    <section className="wrap flex flex-wrap items-start gap-8 pb-24 pt-10">
      <form className="flex min-w-0 flex-[999_1_560px] flex-col gap-6" onSubmit={(e) => { e.preventDefault(); router.push("/booking/summary"); }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-[30px] font-bold text-navy">Ticket Details</h1>
          <Link href={`/matches/${b.match.slug}/seats`} className="link flex items-center gap-1.5"><Icon name="back" size={18} />Change seats</Link>
        </div>
        <MatchStrip match={b.match} />
        <div className="flex flex-col gap-3.5">
          {b.tickets.map((t, i) => (
            <div key={i} className="rise card flex flex-col gap-3.5 !py-6" style={{ "--d": `${i * 50}ms` }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><div className="eyebrow">Ticket {i + 1} of {b.tickets.length}</div><div className="text-[17px] font-bold">{t.category} · {t.seat}</div></div>
                <span className="text-[17px] font-bold">{money(t.price)}</span>
              </div>
              <div><label className="label" htmlFor={`n${i}`}>Name on ticket (optional)</label>
                <input id={`n${i}`} className="input" type="text" autoComplete="off" maxLength={80} placeholder="Leave blank to use the account holder's name" value={names[i] || ""} onChange={(e) => setName(i, e.target.value)} /></div>
            </div>
          ))}
        </div>
        <div className="card flex flex-col gap-3.5">
          <h2 className="text-[19px] font-bold text-navy">Where should we send your tickets?</h2>
          <div className="flex flex-wrap gap-3.5">
            <div className="flex-[1_1_240px]"><label className="label" htmlFor="d-email">Email address (optional)</label><input id="d-email" className="input" type="email" autoComplete="email" placeholder="Uses your account email if left blank" value={b.cart.email || ""} onChange={(e) => b.update({ email: e.target.value })} /></div>
            <div className="flex-[1_1_240px]"><label className="label" htmlFor="d-tel">Mobile number (optional)</label><input id="d-tel" className="input" type="tel" autoComplete="tel" placeholder="+232" value={b.cart.phone || ""} onChange={(e) => b.update({ phone: e.target.value })} /></div>
          </div>
          <p className="text-[12px] text-muted">Your QR tickets and booking confirmation are sent here and saved in My Account.</p>
        </div>
        <button type="submit" className="btn btn-green btn-lg self-start lg:hidden">Continue to Booking Summary <Icon name="arrow" /></button>
      </form>

      <aside className="card flex flex-[1_1_340px] flex-col gap-3.5 lg:sticky lg:top-[100px]">
        <h2 className="text-[25px] font-bold text-navy">Your Tickets</h2>
        {b.lines.map((l) => (
          <div key={l.id} className="tile flex items-start gap-3.5">
            <span className="flex pt-0.5" style={{ color: l.id === "vip" ? "#B89600" : l.color }}><Icon name="seat" size={32} stroke={1.8} /></span>
            <div className="flex-1"><div className="flex justify-between gap-2 text-[16px] font-bold"><span>{l.name} × {l.qty}</span><span>{money(l.total)}</span></div><div className="text-[13px] text-muted">{l.seats}</div></div>
          </div>
        ))}
        <div className="flex flex-col gap-2.5 pt-2 text-[16px]"><Row k={`Subtotal (${b.count} ${b.count === 1 ? "Ticket" : "Tickets"})`} v={money(b.subtotal)} /><Row k="Booking Fee" v={money(b.fees)} /></div>
        <Total k="Total" v={money(b.subtotal + b.fees)} />
        <button type="button" onClick={() => router.push("/booking/summary")} className="btn btn-green btn-lg btn-block">Continue to Booking Summary <Icon name="arrow" /></button>
        <p className="text-[12px] leading-normal text-muted">Your seats are held for {b.cfg.holdMinutes} minutes once you reach payment.</p>
      </aside>
    </section>
  );
}
