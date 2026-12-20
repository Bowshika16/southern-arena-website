import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Steps from "@/components/Steps";
import PaymentForm from "@/components/PaymentForm";
import { currentUser } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { config } from "@/lib/config";
import { money, dateLong, timeShort } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payment" };

export default async function CheckoutPage({ params }) {
  const { ref } = await params;
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/checkout/${ref}`);
  const b = await getBooking(user, ref);
  if (!b) notFound();
  if (b.status === "confirmed") redirect(`/bookings/${ref}/confirmation`);
  if (b.view !== "pending_payment") redirect(`/checkout/${ref}/status`);
  const m = b.match;

  return (
    <>
      <Steps current={5} />
      <section className="wrap flex flex-wrap items-start gap-8 pb-24 pt-8">
        <PaymentForm reference={b.reference} holdExpiresAt={b.holdExpiresAt} total={money(b.total)} lastFailed={b.payment?.status === "failed"} holder={`${user.name} · ${b.contactEmail}${b.contactPhone ? ` · ${b.contactPhone}` : ""}`}>
          <aside className="card flex flex-[1_1_340px] flex-col gap-4">
            <h2 className="text-[23px] font-bold text-navy">Your booking</h2>
            <div className="text-[14px] leading-normal"><strong>{m.title}</strong><br /><span className="text-muted">{dateLong(m.kickoffAt)} · {timeShort(m.kickoffAt)} · {m.venue}</span></div>
            <div className="flex flex-col gap-2.5 text-[15px]">
              {b.groups.map((g) => <div key={g.categoryId} className="flex justify-between gap-4"><span>{g.qty} × {g.category}<span className="block text-[12px] text-muted">{g.seats}</span></span><span>{money(g.total)}</span></div>)}
              <div className="flex justify-between gap-4"><span>Subtotal</span><span>{money(b.subtotal)}</span></div>
              <div className="flex justify-between gap-4"><span>Booking fee</span><span>{money(b.fees)}</span></div>
              <div className="flex justify-between gap-4"><span>{config.taxRatePercent ? `Taxes (${config.taxRatePercent}%)` : "Taxes"}</span><span>{money(b.tax)}</span></div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-mint px-4 py-3.5 text-[18px] font-bold text-pitch"><span>Total payable</span><span className="whitespace-nowrap">{money(b.total)}</span></div>
            <p className="text-[12px] leading-normal text-muted">Need to change something? <Link href={`/matches/${m.slug}/seats`} className="link">Start a new selection</Link>. This hold ends by itself when the timer runs out.</p>
          </aside>
        </PaymentForm>
      </section>
    </>
  );
}
