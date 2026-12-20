import Link from "next/link";
import { redirect } from "next/navigation";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import { ProfileForm, PasswordForm, SignOutButton } from "@/components/AccountForms";
import { currentUser, publicUser } from "@/lib/auth";
import { listBookings } from "@/lib/bookings";
import { statusChip } from "@/lib/status";
import { money, dateParts, timeShort } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account" };

function BookingRow({ b }) {
  const d = dateParts(b.match.kickoffAt), [cls, label] = statusChip(b);
  const action = b.status === "confirmed" ? [`/bookings/${b.reference}`, new Date(b.match.kickoffAt) < new Date() ? "View booking" : "View tickets", "btn-green"]
    : b.view === "payment_pending" ? [`/checkout/${b.reference}/status`, "Check payment", "btn-soft"]
    : b.status === "pending_payment" ? [`/checkout/${b.reference}`, "Complete payment", "btn-green"] : [`/bookings/${b.reference}`, "View booking", "btn-soft"];
  return (
    <article className="lift flex flex-wrap overflow-hidden rounded-[18px] bg-panel">
      <div className="flex w-full items-center justify-center gap-3 bg-navy px-3 py-3 leading-none text-white sm:w-[104px] sm:flex-col sm:gap-1 sm:py-5"><span className="text-[11px] font-semibold tracking-[0.12em]">{d.dow}</span><span className="text-[28px] font-extrabold text-eagle">{d.day}</span><span className="text-[11px] font-semibold tracking-[0.12em]">{d.mon}</span></div>
      <div className="flex min-w-0 flex-[999_1_340px] flex-col gap-1.5 p-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5"><span className={`chip ${cls}`}>{label}</span><span className="text-[12px] text-muted">Ref <strong className="tracking-[0.05em] text-ink">{b.reference}</strong></span></div>
        <h3 className="text-[18px] font-bold text-navy">{b.match.title}</h3>
        <div className="text-[13px] text-muted">{b.match.competitionShort} · Kickoff {timeShort(b.match.kickoffAt)} · {b.summary}</div>
      </div>
      <div className="flex flex-[1_1_200px] flex-col justify-center gap-2 p-5 sm:px-6"><div className="text-[13px] text-muted">Total <strong className="text-[17px] text-ink">{money(b.total)}</strong></div><Link href={action[0]} className={`btn ${action[2]} btn-block !min-h-[46px] !text-[14px]`}>{action[1]}</Link></div>
    </article>
  );
}

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/signin?next=/account");
  const bookings = await listBookings(user), now = new Date();
  const live = (b) => ["confirmed", "pending_payment", "refund_due"].includes(b.status);
  const upcoming = bookings.filter((b) => live(b) && new Date(b.match.kickoffAt) >= now).sort((a, b) => a.match.kickoffAt.localeCompare(b.match.kickoffAt));
  const previous = bookings.filter((b) => !upcoming.includes(b));

  return (
    <>
      <section className="bg-navy text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-5 py-10">
          <div className="rise flex items-center gap-4"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-eagle text-[21px] font-extrabold text-ink">{user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</span><div><div className="text-[11px] font-semibold tracking-[0.2em] text-eagle">MY ACCOUNT</div><h1 className="text-[clamp(23px,3.17vw,32px)] font-bold leading-tight">{user.name}</h1><div className="text-[13px] text-mist">{user.email}</div></div></div>
          <div className="flex flex-wrap gap-3"><Link href="/matches" className="btn btn-yellow"><Icon name="ticket" />Book Tickets</Link><SignOutButton /></div>
        </div>
      </section>
      {!user.email_verified && <div className="bg-warn text-warn-ink"><div className="wrap py-3 text-[14px] font-medium">Your email is not verified yet. <Link href="/verify?next=/account" className="underline">Verify it now</Link> to book tickets.</div></div>}
      <section className="wrap flex flex-col gap-12 pb-24 pt-10">
        <div className="flex flex-col gap-4">
          <div><h2 className="h2">Upcoming bookings</h2><div aria-hidden="true" className="rule bg-eagle" /></div>
          {upcoming.length ? upcoming.map((b, i) => <Reveal key={b.reference} delay={i * 60}><BookingRow b={b} /></Reveal>) : (
            <div className="card flex flex-col items-center gap-2 py-12 text-center"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint text-pitch"><Icon name="ticket" size={28} /></span><h3 className="text-[19px] font-bold text-navy">No upcoming bookings</h3><p className="max-w-[420px] text-[14px] text-muted">When you book tickets for a match they appear here with your QR codes.</p><Link href="/matches" className="btn btn-green mt-2">See upcoming matches</Link></div>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <div><h2 className="h2">Previous bookings</h2><div aria-hidden="true" className="rule bg-pitch" /></div>
          {previous.length ? previous.map((b, i) => <Reveal key={b.reference} delay={Math.min(i, 4) * 60}><BookingRow b={b} /></Reveal>) : <p className="card text-[14px] text-muted">You have no previous bookings yet.</p>}
        </div>
        <div id="profile" className="flex scroll-mt-6 flex-wrap items-start gap-6">
          <div className="card flex-[1_1_380px]"><h2 className="mb-4 text-[21px] font-bold text-navy">Profile</h2><ProfileForm user={publicUser(user)} /></div>
          <div className="card flex-[1_1_380px]"><h2 className="mb-4 text-[21px] font-bold text-navy">Change password</h2><PasswordForm /></div>
        </div>
      </section>
    </>
  );
}
