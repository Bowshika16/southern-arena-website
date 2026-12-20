import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Icon from "@/components/Icon";
import TicketCard from "@/components/TicketCard";
import { currentUser } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { stadium, config } from "@/lib/config";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Booking confirmed" };

export default async function ConfirmationPage({ params }) {
  const { ref } = await params;
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/bookings/${ref}/confirmation`);
  const b = await getBooking(user, ref);
  if (!b) notFound();
  if (b.status !== "confirmed") redirect(`/checkout/${ref}/status`);

  return (
    <>
      <section className="bg-pitch text-white">
        <div className="wrap flex flex-wrap items-center gap-x-8 gap-y-5 py-10">
          <span className="pop flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white text-pitch"><Icon name="check" size={34} stroke={3} /></span>
          <div className="rise min-w-[260px] flex-1">
            <h1 className="text-[clamp(25px,3.52vw,35px)] font-bold leading-tight">Booking confirmed</h1>
            <p className="text-[16px] text-white/90">Payment of {money(b.total)} received. {config.smtpConfigured ? `Your tickets were emailed to ${b.contactEmail}.` : `Your tickets are saved in My Account.`}</p>
          </div>
          <div className="rise rounded-2xl bg-white/15 px-6 py-4" style={{ "--d": "100ms" }}><div className="text-[11px] tracking-[0.12em]">BOOKING REFERENCE</div><div className="text-[23px] font-extrabold tracking-[0.08em] text-eagle">{b.reference}</div></div>
        </div>
      </section>
      <section className="wrap flex flex-col gap-6 pb-24 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="h2">Your digital tickets</h2><p className="text-[14px] text-muted">{b.tickets.length} {b.tickets.length === 1 ? "ticket" : "tickets"}. Each QR code admits one person, once.</p></div>
          <div className="flex flex-wrap gap-3"><a href={`/api/bookings/${b.reference}/pdf`} className="btn btn-green"><Icon name="download" />Download all (PDF)</a><Link href="/account" className="btn btn-soft">Go to My Account</Link></div>
        </div>
        {b.tickets.map((t, i) => <TicketCard key={t.number} booking={b} ticket={t} index={i} holderFallback={user.name} gateOpening={stadium.gateOpening} />)}
        <div className="card flex flex-col gap-2.5">
          <h2 className="text-[19px] font-bold text-navy">On match day</h2>
          <ul className="list-disc pl-5 text-[14px] leading-[1.7] text-muted"><li>Gates open: {stadium.gateOpening}. Arrive early to avoid queues.</li><li>Show each QR code at the gate on your phone or printed. Turn your screen brightness up.</li><li>Each ticket can be scanned once. Do not share screenshots of your QR codes.</li><li>Lost your tickets? Sign in and open My Account to view or download them again.</li></ul>
        </div>
      </section>
    </>
  );
}
