"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/cart";
import Icon from "./Icon";
import { Notice } from "./booking";

export function useCountdown(iso) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [iso]);
  return left;
}
export const clock = (s) => (s == null ? "--:--" : `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`);

function Method({ id, title, sub, tag, method, setMethod }) {
  return (
    <label className={`flex min-h-11 cursor-pointer items-center gap-3.5 rounded-[14px] px-[18px] py-4 transition-colors duration-200 ${method === id ? "bg-mint" : "bg-white hover:bg-[#EDF3EF]"}`}>
      <input type="radio" name="method" checked={method === id} onChange={() => setMethod(id)} className="h-5 w-5 accent-[#087A45]" />
      <span className="flex-1"><span className="block text-[16px] font-bold">{title}</span><span className="text-[13px] text-muted">{sub}</span></span>{tag}
    </label>
  );
}

export default function PaymentForm({ reference, holdExpiresAt, total, holder, lastFailed, children }) {
  const router = useRouter();
  const left = useCountdown(holdExpiresAt);
  const [method, setMethod] = useState("mobile_money");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { if (left === 0) router.replace(`/checkout/${reference}/status`); }, [left, reference, router]);

  async function pay(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError(null);
    const r = await api(`/api/bookings/${reference}/pay`, { method: "POST", body: { method, payerHint: method === "mobile_money" ? f.msisdn : "" } });
    if (!r.ok) {
      if (["hold_expired", "payment_pending", "already_paid"].includes(r.data.code)) { router.replace(`/checkout/${reference}/status`); return; }
      setError(r.data.error); setBusy(false); return;
    }
    window.location.assign(r.data.redirectUrl); // hand over to the payment provider
  }

  return (
    <>
      <form onSubmit={pay} className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
        <div role="timer" aria-live="off" className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl px-5 py-4 text-[15px] ${left != null && left < 120 ? "bg-danger" : "bg-hold"}`}>
          <span className="flex items-center gap-2.5"><Icon name="clock" size={22} /><span>Your tickets are held for <strong className="text-[18px] tabular-nums">{clock(left)}</strong>. Pay before the timer ends or they are released.</span></span>
          <span className="text-[13px]">Booking reference <strong className="tracking-[0.06em]">{reference}</strong></span>
        </div>
        <h1 className="text-[30px] font-bold text-navy">Payment</h1>
        {lastFailed && <Notice>Your last payment was not completed and no money was taken. You can try again or choose another method.</Notice>}
        <div className="card flex flex-col gap-3.5">
          <h2 className="text-[19px] font-bold text-navy">Choose a payment method</h2>
          <Method method={method} setMethod={setMethod} id="mobile_money" title="Mobile Money" sub="Approve the payment prompt on your phone" tag={<span className="chip chip-green">Most used</span>} />
          {method === "mobile_money" && (
            <div className="rise flex flex-wrap gap-3.5 px-1 pb-2">
              <div className="flex-[1_1_220px]"><label className="label" htmlFor="prov">Provider</label><select id="prov" name="provider" className="input"><option>Orange Money</option><option>Afrimoney</option><option>QMoney</option></select></div>
              <div className="flex-[1_1_220px]"><label className="label" htmlFor="msisdn">Mobile money number</label><input id="msisdn" name="msisdn" type="tel" inputMode="tel" className="input" placeholder="+232" required pattern="\+?[0-9 \(\)\-]{7,20}" /></div>
            </div>
          )}
          <Method method={method} setMethod={setMethod} id="card" title="Debit or Credit Card" sub="You finish on the payment provider’s secure page" />
          {method === "card" && <p className="rise px-1 pb-2 text-[13px] leading-normal text-muted">When you press Pay you are taken to the card provider to enter your card details. Southern Arena does not see or store your card number.</p>}
          <p className="text-[12px] text-muted">Available payment methods depend on the stadium&apos;s confirmed merchant account.</p>
        </div>
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="mb-1 text-[18px] font-bold text-navy">Ticket holder</h2><div className="text-[14px] text-muted">{holder}</div><div className="mt-0.5 text-[12px] text-muted">Tickets and your confirmation are sent to this email.</div></div>
          <Link href="/account#profile" className="link py-2.5">Change</Link>
        </div>
        {error && <Notice>{error}</Notice>}
        <button type="submit" disabled={busy || left === 0} className="btn btn-green btn-lg btn-block"><Icon name="lock" size={22} />{busy ? "Connecting to the payment provider…" : `Pay ${total}`}</button>
        <p className="text-[12px] leading-normal text-muted">Tickets are issued only after your payment is verified. By paying you accept the <Link href="/contact#policy" className="link">terms of sale and the refund policy</Link>.</p>
      </form>
      {children}
    </>
  );
}
