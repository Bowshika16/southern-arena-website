import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Icon from "@/components/Icon";
import PendingWatcher from "@/components/PendingWatcher";
import { currentUser } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { stadium } from "@/lib/config";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payment status" };

function Shell({ tone, icon, title, children }) {
  const c = { amber: "bg-warn text-warn-ink", red: "bg-danger text-danger-ink", grey: "bg-line text-muted" }[tone];
  return (
    <section className="wrap py-14 md:py-20">
      <div className="rise card mx-auto flex max-w-[640px] flex-col gap-4 sm:!p-10">
        <span className={`pop flex h-14 w-14 items-center justify-center rounded-full ${c}`}><Icon name={icon} size={28} /></span>
        <h1 className="text-[25px] font-bold text-navy">{title}</h1>
        {children}
      </div>
    </section>
  );
}
const Ref = ({ b }) => <div className="flex flex-col gap-2 rounded-[14px] bg-white p-5 text-[14px]"><div className="flex justify-between gap-4"><span className="text-muted">Booking reference</span><strong className="tracking-[0.06em]">{b.reference}</strong></div><div className="flex justify-between gap-4"><span className="text-muted">Match</span><span className="text-right font-semibold">{b.match.title}</span></div><div className="flex justify-between gap-4"><span className="text-muted">Amount</span><strong>{money(b.total)}</strong></div></div>;

export default async function StatusPage({ params }) {
  const { ref } = await params;
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/checkout/${ref}/status`);
  const b = await getBooking(user, ref);
  if (!b) notFound();
  if (b.status === "confirmed") redirect(`/bookings/${ref}/confirmation`);
  const seats = `/matches/${b.match.slug}/seats`;

  if (b.view === "payment_pending") return (
    <Shell tone="amber" icon="clock" title="We are confirming your payment">
      <p className="text-[15px] leading-normal text-muted">Your payment has not been confirmed yet. This can take a few minutes. <strong className="text-ink">Please do not pay again.</strong> Your tickets stay held while we wait.</p>
      <Ref b={b} />
      <PendingWatcher reference={b.reference} />
      <p className="text-[13px] leading-normal text-muted">You can leave this page. As soon as the payment is confirmed your tickets appear in <Link href="/account" className="link">My Account</Link> and are emailed to you.</p>
    </Shell>
  );
  if (b.status === "pending_payment") return (
    <Shell tone="red" icon="alert" title={b.payment?.status === "failed" ? "Payment was not completed" : "Payment not finished"}>
      <p className="text-[15px] leading-normal text-muted">{b.payment?.status === "failed" ? "No money was taken. Your tickets are still held, so you can try again or choose another payment method." : "Your tickets are still held. Go back to payment to finish your booking."}</p>
      <Ref b={b} />
      <Link href={`/checkout/${b.reference}`} className="btn btn-green btn-lg btn-block">Try Payment Again</Link>
      <Link href="/contact" className="link py-1 text-center">Contact support</Link>
    </Shell>
  );
  if (b.status === "refund_due") return (
    <Shell tone="amber" icon="info" title="Payment received after the hold ended">
      <p className="text-[15px] leading-normal text-muted">Your payment arrived after your tickets were released and they could not be reserved again. The stadium team will refund you. Contact support with your booking reference.</p>
      <Ref b={b} />
      <Link href="/contact" className="btn btn-green btn-block">Contact support</Link>
    </Shell>
  );
  return (
    <Shell tone="grey" icon="clock" title={b.status === "cancelled" ? "This booking was cancelled" : "Your ticket hold has expired"}>
      <p className="text-[15px] leading-normal text-muted">{b.status === "cancelled" ? "This booking is no longer active." : "The time to complete payment ended, so the tickets were released. You have not been charged. You can start a new booking if tickets are still available."}</p>
      {b.match.bookable ? <Link href={seats} className="btn btn-green btn-lg btn-block">Start a New Booking</Link> : <Link href="/matches" className="btn btn-green btn-lg btn-block">See Upcoming Matches</Link>}
      <p className="text-[12px] text-muted">Questions? {stadium.supportPhone} · {stadium.supportEmail}</p>
    </Shell>
  );
}
