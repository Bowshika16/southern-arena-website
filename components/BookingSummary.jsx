"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Icon from "./Icon";
import { useBooking, Stepper, Row, Total, EmptyBasket, Loading, MatchStrip, money } from "./booking";
import { api } from "@/lib/cart";

export default function BookingSummary() {
  const router = useRouter();
  const b = useBooking();
  const [busy, setBusy] = useState(false);
  if (b.cart === null || b.loading) return <Loading />;
  if (!b.match) return <EmptyBasket error={b.error} />;

  async function next() {
    setBusy(true);
    const me = await api("/api/auth/me");
    const user = me.data.user;
    if (!user) router.push("/signin?next=/booking/start");
    else if (!user.verified) router.push("/verify?next=/booking/start");
    else router.push("/booking/start");
  }

  return (
    <section className="wrap flex flex-wrap items-start gap-8 pb-24 pt-10">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-[30px] font-bold text-navy">Booking summary</h1>
          <Link href="/booking/details" className="link flex items-center gap-1.5"><Icon name="back" size={18} />Ticket details</Link>
        </div>
        <MatchStrip match={b.match} />
        <div className="card flex flex-col gap-3">
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-[19px] font-bold text-navy">Your tickets</h2><Link href={`/matches/${b.match.slug}/seats`} className="link">Change seats</Link></div>
          {!b.count && <p className="rounded-[14px] bg-white p-6 text-center text-[14px] text-muted">Your booking is empty. <Link href={`/matches/${b.match.slug}/seats`} className="link">Select seats</Link></p>}
          {b.lines.map((l) => (
            <div key={l.id} className="tile flex flex-wrap items-center gap-x-5 gap-y-3">
              <span aria-hidden="true" className="h-11 w-3.5 shrink-0 rounded-full" style={{ background: l.color }} />
              <span className="min-w-0 flex-[999_1_200px]"><span className="block text-[17px] font-bold">{l.name}</span><span className="text-[13px] text-muted">{money(l.price)} each · {l.seats}</span></span>
              <Stepper qty={l.qty} max={l.max} name={l.name} onChange={(n) => b.setQty(l.id, n)} onWhite />
              <strong className="min-w-[96px] text-right text-[17px]">{money(l.total)}</strong>
              <button type="button" aria-label={`Remove ${l.name} tickets`} onClick={() => b.setQty(l.id, 0)} className="flex h-11 w-11 items-center justify-center text-muted hover:text-danger-ink"><Icon name="trash" /></button>
            </div>
          ))}
        </div>
        <p className="text-[13px] leading-normal text-muted">Prices, fees and availability are confirmed by the stadium system when you continue. One QR ticket is issued for each ticket after payment is verified.</p>
      </div>

      <aside className="card flex flex-[1_1_340px] flex-col gap-4 lg:sticky lg:top-[100px]">
        <h2 className="text-[23px] font-bold text-navy">Order total</h2>
        <div className="flex flex-col gap-2.5 text-[15px]">
          {b.lines.map((l) => <Row key={l.id} k={`${l.qty} × ${l.name}`} v={money(l.total)} />)}
          <Row k="Subtotal" v={money(b.subtotal)} /><Row k={`Booking fee (${money(b.cfg.bookingFee)} per ticket)`} v={money(b.fees)} />
          <Row k={b.cfg.taxRatePercent ? `Taxes (${b.cfg.taxRatePercent}%)` : "Taxes"} v={money(b.tax)} />
        </div>
        <Total k="Total payable" v={money(b.total)} />
        <button type="button" onClick={next} disabled={!b.count || busy} className="btn btn-green btn-lg btn-block"><Icon name="lock" size={22} />{busy ? "One moment…" : "Continue"} <Icon name="arrow" /></button>
        <p className="text-[12px] leading-normal text-muted">Next you sign in or create an account. If you are already signed in you go straight to payment.</p>
        <p className="text-[12px] leading-normal text-muted">Your tickets are held for {b.cfg.holdMinutes} minutes once you reach payment.</p>
      </aside>
    </section>
  );
}
