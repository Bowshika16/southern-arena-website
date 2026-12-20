import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Icon from "@/components/Icon";
import TicketCard from "@/components/TicketCard";
import { currentUser } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { stadium } from "@/lib/config";
import { money, dateLong, timeShort, dateTime } from "@/lib/format";
import { statusChip } from "@/lib/status";

export const dynamic = "force-dynamic";
export const metadata = { title: "Booking details" };

export default async function BookingPage({ params }) {
  const { ref } = await params;
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/bookings/${ref}`);
  const b = await getBooking(user, ref);
  if (!b) notFound();
  const m = b.match, [cls, label] = statusChip(b);
  const pay = { succeeded: "Paid", failed: "Failed", pending: "Being confirmed", initiated: "Not completed" };

  return (
    <section className="wrap flex flex-col gap-6 pb-24 pt-10">
      <Link href="/account" className="link flex items-center gap-1.5 self-start"><Icon name="back" size={18} />My Account</Link>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[20px] bg-navy px-6 py-7 text-white sm:px-8">
        <div className="min-w-[260px] flex-1"><div className="text-[12px] font-semibold text-eagle">{m.competition}</div><h1 className="text-[clamp(21px,2.99vw,28px)] font-bold leading-tight">{m.title}</h1><div className="mt-1 text-[14px] text-mist">{dateLong(m.kickoffAt)} · Kickoff {timeShort(m.kickoffAt)} · {m.venue}</div></div>
        <div className="flex flex-col items-start gap-2"><span className={`chip ${cls}`}>{label}</span><span className="text-[13px] text-mist">Reference <strong className="tracking-[0.06em] text-white">{b.reference}</strong></span></div>
      </div>
      {m.state === "cancelled" && <div className="rounded-xl bg-danger px-4 py-3 text-[14px] font-medium text-danger-ink">This match has been cancelled. See the <Link href="/contact#policy" className="underline">refund and cancellation policy</Link> or contact support with your booking reference.</div>}

      <div className="flex flex-wrap items-start gap-6">
        <div className="card flex flex-[2_1_420px] flex-col gap-3">
          <h2 className="text-[19px] font-bold text-navy">Tickets in this booking</h2>
          {b.groups.map((g) => <div key={g.categoryId} className="tile flex flex-wrap items-center gap-x-5 gap-y-1"><span aria-hidden="true" className="h-10 w-3.5 rounded-full" style={{ background: g.color }} /><span className="min-w-0 flex-1"><span className="block text-[16px] font-bold">{g.qty} × {g.category}</span><span className="text-[13px] text-muted">{g.seats}</span></span><strong className="text-[16px]">{money(g.total)}</strong></div>)}
        </div>
        <div className="card flex flex-[1_1_300px] flex-col gap-2.5 text-[14px]">
          <h2 className="text-[19px] font-bold text-navy">Payment</h2>
          {[["Subtotal", money(b.subtotal)], ["Booking fee", money(b.fees)], ["Taxes", money(b.tax)]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><span className="text-muted">{k}</span><span>{v}</span></div>)}
          <div className="flex justify-between gap-4 text-[17px] font-bold text-pitch"><span>Total</span><span>{money(b.total)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-muted">Status</span><span className="font-semibold">{b.payment ? pay[b.payment.status] : "Not paid"}</span></div>
          {b.payment && <div className="flex justify-between gap-4"><span className="text-muted">Method</span><span>{b.payment.method === "card" ? "Card" : "Mobile money"}</span></div>}
          <div className="flex justify-between gap-4"><span className="text-muted">Booked</span><span className="text-right">{dateTime(b.createdAt)}</span></div>
          {b.status === "pending_payment" && b.view !== "payment_pending" && <Link href={`/checkout/${b.reference}`} className="btn btn-green btn-block mt-2">Complete payment</Link>}
          {b.view === "payment_pending" && <Link href={`/checkout/${b.reference}/status`} className="btn btn-soft btn-block mt-2">Check payment status</Link>}
        </div>
      </div>

      {b.tickets.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2"><h2 className="h2">Digital tickets</h2><a href={`/api/bookings/${b.reference}/pdf`} className="btn btn-green"><Icon name="download" />Download all (PDF)</a></div>
          {b.tickets.map((t, i) => <TicketCard key={t.number} booking={b} ticket={t} index={i} holderFallback={user.name} gateOpening={stadium.gateOpening} />)}
        </>
      )}
      <p className="text-[13px] text-muted">Need help with this booking? <Link href="/contact" className="link">Contact support</Link> and quote reference {b.reference}.</p>
    </section>
  );
}
