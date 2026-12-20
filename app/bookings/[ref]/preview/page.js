import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Icon from "@/components/Icon";
import TicketCard from "@/components/TicketCard";
import PreviewBar from "@/components/PreviewBar";
import { currentUser } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { stadium } from "@/lib/config";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Confirmation preview" };

/**
 * A sample of the confirmation page, shown after sign-in and before payment.
 * It uses the seats held for this booking, but the codes are samples: real tickets are issued only after payment.
 */
export default async function ConfirmationPreviewPage({ params }) {
  const { ref } = await params;
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/bookings/${ref}/preview`);
  const b = await getBooking(user, ref);
  if (!b) notFound();
  if (b.status === "confirmed") redirect(`/bookings/${ref}/confirmation`);
  if (b.view !== "pending_payment") redirect(`/checkout/${ref}/status`);

  const tickets = b.items.map((it, i) => ({ ...it, number: `SAT-SAMPLE-${String(i + 1).padStart(2, "0")}`, status: "valid" }));

  return (
    <>
      <PreviewBar reference={b.reference} holdExpiresAt={b.holdExpiresAt} total={money(b.total)} />
      <section className="bg-pitch text-white">
        <div className="wrap flex flex-wrap items-center gap-x-8 gap-y-5 py-10">
          <span className="pop flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-pitch"><Icon name="check" size={34} stroke={3} /></span>
          <div className="rise min-w-[260px] flex-1">
            <span className="mb-2 inline-block rounded bg-eagle px-2 py-0.5 text-[11px] font-bold tracking-[0.14em] text-navy">SAMPLE CONFIRMATION</span>
            <h1 className="text-[clamp(25px,3.52vw,35px)] font-bold leading-tight">Booking confirmed</h1>
            <p className="text-[16px] text-white/90">You will see this page once your payment of {money(b.total)} is received. Your tickets are also saved in My Account.</p>
          </div>
          <div className="rise rounded-2xl bg-white/15 px-6 py-4" style={{ "--d": "100ms" }}><div className="text-[11px] tracking-[0.12em]">BOOKING REFERENCE</div><div className="text-[23px] font-extrabold tracking-[0.08em] text-eagle">{b.reference}</div></div>
        </div>
      </section>
      <section className="wrap flex flex-col gap-6 pb-24 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="h2">Your digital tickets</h2><p className="text-[14px] text-muted">{tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}. Each ticket has a barcode and a QR code and admits one person, once.</p></div>
          <Link href={`/checkout/${b.reference}`} className="btn btn-green">Continue to payment <Icon name="arrow" /></Link>
        </div>
        {tickets.map((t, i) => <TicketCard key={t.number} booking={b} ticket={t} index={i} total={tickets.length} holderFallback={user.name} gateOpening={stadium.gateOpening} sample />)}
        <div className="card flex flex-col gap-2.5">
          <h2 className="text-[19px] font-bold text-navy">On match day</h2>
          <ul className="list-disc pl-5 text-[14px] leading-[1.7] text-muted"><li>Gates open: {stadium.gateOpening}. Arrive early to avoid queues.</li><li>Show each code at the gate on your phone or printed. Turn your screen brightness up.</li><li>Each ticket can be scanned once. Do not share screenshots of your codes.</li><li>Lost your tickets? Sign in and open My Account to view or download them again.</li></ul>
        </div>
        <Link href={`/checkout/${b.reference}`} className="btn btn-green btn-lg btn-block"><Icon name="lock" size={22} />Continue to payment · {money(b.total)}</Link>
      </section>
    </>
  );
}
