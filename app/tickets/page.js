import Link from "next/link";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import PageHero from "@/components/PageHero";
import StadiumMap from "@/components/StadiumMap";
import { categoryOverview } from "@/lib/data";
import { config } from "@/lib/config";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tickets and prices" };

const ICON = { vip: "crown", cov: "seat", ga: "people", grp: "group" };
const WHO = { vip: "Best view of the pitch from the centre of the main stand, with premium seats.", cov: "Numbered seats under the roof on either side of the VIP block.", ga: "Numbered seats behind each goal and in the stand opposite the main stand.", grp: "Two blocks kept for clubs, schools and organisations who want to sit together." };

export default async function TicketsPage() {
  const cats = await categoryOverview();
  return (
    <>
      <PageHero crumb="Tickets" title="Tickets and" accent="Prices" text="Four ticket categories for every match. Prices can differ by match, and the price you see on the match page is the price you pay, plus the booking fee." image="/images/main-stand.jpg" />
      <section className="wrap flex flex-col gap-14 pb-24 pt-12">
        <div className="grid gap-5 sm:grid-cols-2">
          {cats.map((c, i) => (
            <Reveal key={c.id} delay={i * 70} className="card flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-3 text-[21px] font-bold text-navy"><span className="flex h-12 w-12 items-center justify-center rounded-full text-white" style={{ background: c.id === "vip" ? "#171717" : c.color }}><Icon name={ICON[c.id] || "ticket"} size={26} stroke={1.8} color={c.id === "vip" ? "#FFD900" : "#FFFFFF"} /></span>{c.name}</span>
                <span className="text-right text-[12px] text-muted">{c.id === "grp" ? "From" : "Standard price"}<strong className="block text-[23px] font-extrabold leading-tight text-pitch">{money(c.price)}</strong></span>
              </div>
              <p className="text-[14px] leading-relaxed text-muted">{WHO[c.id] || c.description}</p>
              <div className="flex flex-wrap gap-2 text-[12px]"><span className="chip chip-grey">{c.total.toLocaleString("en-US")} seats</span><span className="chip chip-grey">{c.seated ? "Numbered seats" : c.id === "grp" ? "Seated together" : "Open seating"}</span></div>
            </Reveal>
          ))}
        </div>

        <Reveal className="flex flex-wrap items-center gap-8">
          <div className="flex flex-[1_1_360px] flex-col gap-3">
            <h2 className="h2">Where each category sits</h2><div aria-hidden="true" className="rule bg-eagle" />
            <p className="text-[15px] leading-relaxed text-muted">The covered main stand runs along one touchline with the VIP blocks at its centre. General Admission fills the stands behind each goal and the stand opposite, with the Group Section at its centre.</p>
            <Link href="/seating-plan" className="link flex items-center gap-1.5 py-2">Open the full seating plan <Icon name="arrow" size={18} /></Link>
          </div>
          <div className="min-w-0 flex-[1_1_420px] "><StadiumMap cats={cats} interactive={false} /></div>
        </Reveal>

        <div className="grid gap-5 md:grid-cols-3">
          {[["ticket", "How to buy", `Pick a match, choose your section on the seat map, sign in and pay. You can book up to ${config.maxPerCategory} tickets per category in one booking.`], ["clock", "Held while you pay", `Once you reach payment your tickets are held for ${config.holdMinutes} minutes. If the time ends before you pay they go back on sale.`], ["qr", "Entry with QR", "You get one QR ticket per ticket bought, in My Account and as a PDF. Each code is scanned once at the gate."]].map(([i, t, d], n) => (
            <Reveal key={t} delay={n * 70} className="card"><Icon name={i} size={34} stroke={1.6} color="#087A45" /><h3 className="mb-1.5 mt-3 text-[18px] font-semibold">{t}</h3><p className="text-[13px] leading-relaxed text-muted">{d}</p></Reveal>
          ))}
        </div>

        <Reveal className="flex flex-wrap items-center justify-between gap-5 rounded-[22px] bg-navy px-7 py-9 text-white sm:px-10">
          <div><h2 className="text-[25px] font-bold">Ready for match day?</h2><p className="text-[15px] text-mist">Fees: {money(config.bookingFee)} booking fee per ticket, shown before you pay.</p></div>
          <Link href="/matches" className="btn btn-yellow btn-lg"><Icon name="ticket" size={22} />See Upcoming Matches</Link>
        </Reveal>
      </section>
    </>
  );
}
