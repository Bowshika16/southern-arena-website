import Weave from "@/components/Weave";
import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import Marquee from "@/components/Marquee";
import { MatchCard, Teams } from "@/components/MatchBits";
import { featuredMatch, listUpcomingMatches, categoryOverview } from "@/lib/data";
import { dateLong, timeShort, money, dateParts } from "@/lib/format";

export const dynamic = "force-dynamic";

const CAT_ART = {
  vip: { bg: "#171717", grad: "linear-gradient(90deg,#171717 38%,rgba(23,23,23,.72) 56%,rgba(23,23,23,.15) 100%)", img: "/images/main-stand.jpg", pos: "28% 55%", icon: "crown", ic: "#FFD900", blurb: "Best view, premium comfort and facilities" },
  cov: { bg: "#171717", grad: "linear-gradient(90deg,#171717 38%,rgba(23,23,23,.72) 56%,rgba(23,23,23,.15) 100%)", img: "/images/stand-side.jpg", pos: "12% 50%", icon: "seat", ic: "#FFFFFF", blurb: "Comfortable seating with roof coverage" },
  ga: { bg: "#171717", grad: "linear-gradient(90deg,#171717 38%,rgba(23,23,23,.72) 56%,rgba(23,23,23,.15) 100%)", img: "/images/stadium-aerial.jpg", pos: "40% 50%", icon: "people", ic: "#FFFFFF", blurb: "Numbered seats on three sides of the pitch" },
  grp: { bg: "#171717", grad: "linear-gradient(90deg,#171717 38%,rgba(23,23,23,.72) 56%,rgba(23,23,23,.15) 100%)", img: "/images/main-stand.jpg", pos: "88% 50%", icon: "group", ic: "#FFFFFF", blurb: "For clubs, schools and organisations" },
};
const FEATURES = [["ticket", "Instant Booking", "Book online in a few steps"], ["qr", "Digital Tickets", "QR code entry at the stadium"], ["shield", "Secure Payments", "Safe and reliable transactions"], ["headset", "Customer Support", "We're here to help"], ["seat", "Choose Your Section", "Pick your stand on the seat map"]];
const STEPS = [["Pick a match", "Browse upcoming fixtures, dates and kickoff times."], ["Choose your seats", "Pick a section on the stadium seat map and how many tickets you need."], ["Review, sign in and pay", "Check your booking summary, sign in and pay online. Your tickets are held while you pay."], ["Scan in at the gate", "Get a QR ticket for every ticket you buy, by email and in My Account."]];

export default async function Home() {
  const featured = await featuredMatch();
  const { matches: all } = await listUpcomingMatches({ pageSize: 12 });
  const upcoming = all.filter((m) => m.slug !== featured?.slug).slice(0, 3);
  const cats = await categoryOverview();

  return (
    <>
      {/* Hero */}
      <section className="hero relative overflow-hidden bg-[#052A22]">
        <div className="absolute inset-y-0 right-0 w-full overflow-hidden md:w-[80%]">
          <Image src="/images/hero-southern-arena-vivid.jpg" alt="Players warming up on the pitch at Southern Arena Stadium, Bo, with the covered main stand behind" fill priority quality={90} sizes="(max-width: 768px) 100vw, 80vw" className="slow-zoom object-cover object-[60%_50%]" />
        </div>
        <div aria-hidden="true" className="hero-shade absolute inset-0" />
        <Weave id="hero-weave" className="hero-pattern absolute inset-y-0 left-0 h-full w-[46%] max-md:w-full" />
        <div className="wrap-wide relative pb-14 pt-[134px] md:pb-[76px] md:pt-[150px]">
          <div className="flex max-w-[760px] flex-col gap-4 text-white">
            <div className="rise flex items-center gap-3.5 text-[13px] font-semibold tracking-[0.2em]">SOUTHERN ARENA STADIUM <span aria-hidden="true" className="h-[3px] w-16 bg-eagle" /></div>
            <h1 className="rise display text-[clamp(46px,6.16vw,81px)] leading-[0.93]" style={{ "--d": "80ms" }}>Live Football <span className="hero-gold block pb-[0.08em]">in Bo</span></h1>
            <p className="rise max-w-[500px] text-[18px] leading-snug" style={{ "--d": "160ms" }}>Book official match tickets, choose your seat and experience the game at Southern Arena Stadium.</p>
            <div className="rise flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[17px]" style={{ "--d": "220ms" }}>
              <span className="flex items-center gap-2"><Icon name="pin" size={22} color="#FFD900" />Bo, Sierra Leone</span>
              <span aria-hidden="true" className="h-[22px] w-px bg-white/50" />
              <span className="flex items-center gap-2"><Icon name="people" size={24} /><strong className="font-bold text-eagle">6,000</strong> Seating Capacity</span>
            </div>
            <Link href="/matches" className="rise hero-cta mt-2 self-start" style={{ "--d": "300ms" }}><Icon name="ticket" size={28} />Book Tickets Now <Icon name="arrow" size={24} /></Link>
          </div>
        </div>
      </section>

      {/* Fixtures ticker */}
      {all.length > 0 && (
        <div className="bg-ink py-3 text-white">
          <Marquee seconds={Math.max(30, all.length * 9)} label="Upcoming fixtures">
            {all.map((m) => { const d = dateParts(m.kickoffAt); return (
              <Link key={m.slug} href={`/matches/${m.slug}`} className="mx-6 flex items-center gap-3 whitespace-nowrap text-[13px] transition-colors hover:text-eagle">
                <span className="font-bold text-eagle">{d.dow} {d.day} {d.mon}</span><span>{m.title}</span><span className="text-mist">{timeShort(m.kickoffAt)}</span>
                {m.state === "cancelled" && <span className="chip chip-red !py-0.5">Cancelled</span>}{m.state === "sold_out" && <span className="chip chip-grey !py-0.5">Sold out</span>}
                <span aria-hidden="true" className="ml-6 h-1.5 w-1.5 rounded-full bg-eagle" />
              </Link>); })}
          </Marquee>
        </div>
      )}

      {/* Featured match */}
      {featured && (
        <section className="wrap-wide pt-14">
          <Reveal>
            <Link href={`/matches/${featured.slug}/seats`} className="lift flex flex-wrap items-center gap-x-12 gap-y-7 rounded-[22px] bg-panel px-6 py-8 text-navy [&_.text-eagle]:!text-pitch sm:px-11 sm:py-9">
              <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-3.5">
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5"><span className="chip bg-eagle tracking-[0.12em] text-ink">FEATURED MATCH</span><span className="text-[14px] text-muted">{featured.competition}</span></div>
                <Teams match={featured} size={54} className="text-[clamp(23px,2.99vw,35px)] font-bold leading-tight" />
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-muted">
                  <span className="flex items-center gap-2"><Icon name="calendar" color="#087A45" />{dateLong(featured.kickoffAt)}</span>
                  <span className="flex items-center gap-2"><Icon name="clock" color="#087A45" />Kickoff {timeShort(featured.kickoffAt)}</span>
                  <span className="flex items-center gap-2"><Icon name="pin" color="#087A45" />{featured.venue}</span>
                </div>
              </div>
              <div className="flex flex-[1_1_220px] flex-col gap-3">
                <div className="text-[14px] text-muted">Tickets from <strong className="block text-[30px] font-extrabold leading-tight text-navy">{money(featured.fromPrice)}</strong></div>
                <span className="btn btn-green btn-block">Book Tickets <Icon name="arrow" /></span>
              </div>
            </Link>
          </Reveal>
        </section>
      )}

      {/* Upcoming matches */}
      <section className="wrap-wide pb-4 pt-14">
        <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="h2">Upcoming Matches</h2><div aria-hidden="true" className="rule bg-eagle" /></div>
          <Link href="/matches" className="link flex items-center gap-1.5 text-[16px]">View All Matches <Icon name="arrow" size={18} /></Link>
        </Reveal>
        {upcoming.length ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{upcoming.map((m, i) => <Reveal key={m.slug} delay={i * 90} className="h-full"><MatchCard match={m} /></Reveal>)}</div>
        ) : !featured && (
          <div className="card text-center"><h3 className="text-[19px] font-bold text-navy">No upcoming matches right now</h3><p className="mt-1 text-muted">New fixtures appear here as soon as tickets go on sale. Please check back soon.</p></div>
        )}
      </section>

      {/* Ticket categories */}
      <section className="wrap-wide pb-10 pt-12">
        <Reveal><h2 className="h2">Ticket Categories</h2><div aria-hidden="true" className="rule mb-6 bg-pitch" /></Reveal>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cats.map((c, i) => { const a = CAT_ART[c.id] || CAT_ART.ga; return (
            <Reveal key={c.id} delay={i * 70}>
              <Link href="/tickets" className="lift group relative flex min-h-[156px] overflow-hidden rounded-2xl text-white" style={{ background: a.bg }}>
                <Image src={a.img} alt="" fill sizes="(max-width: 640px) 100vw, 320px" className="!left-auto !w-[62%] object-cover transition-transform duration-700 group-hover:scale-105" style={{ objectPosition: a.pos }} />
                <span aria-hidden="true" className="absolute inset-0" style={{ background: a.grad }} />
                <span className="relative flex max-w-[66%] flex-col gap-1.5 px-5 py-[18px]">
                  <span className="flex items-center gap-2.5 text-[20px] font-bold leading-[1.05]"><Icon name={a.icon} size={34} stroke={1.8} color={a.ic} />{c.name}</span>
                  <span className="flex-1 text-[13px] leading-snug">{a.blurb}</span>
                  <span className="chip self-start bg-eagle !text-[13px] text-ink">{c.id === "grp" ? "From " : ""}{money(c.price)}</span>
                </span>
              </Link>
            </Reveal>); })}
        </div>
      </section>

      {/* Feature marquee */}
      <section className="bg-pitch py-5 text-white">
        <Marquee seconds={36} label="Why book online">
          {FEATURES.map(([icon, t, s]) => (
            <div key={t} className="mx-8 flex items-center gap-3.5 whitespace-nowrap">
              <Icon name={icon} size={36} stroke={1.6} color="#FFD900" /><div><div className="text-[15px] font-semibold">{t}</div><div className="text-[12px]">{s}</div></div>
            </div>))}
        </Marquee>
      </section>

      {/* How booking works */}
      <section className="wrap-wide pb-6 pt-16">
        <Reveal><h2 className="h2">How Booking Works</h2><div aria-hidden="true" className="rule mb-6 bg-sky" /></Reveal>
        <ol className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map(([t, d], i) => (
            <Reveal as="li" key={t} delay={i * 80} className="card">
              <div className={`flex h-10 w-10 items-center justify-center rounded-full text-[16px] font-bold ${i === 3 ? "bg-eagle text-ink" : "bg-pitch text-white"}`}>{i + 1}</div>
              <h3 className="mb-1.5 mt-3.5 text-[18px] font-semibold">{t}</h3><p className="text-[13px] leading-relaxed text-muted">{d}</p>
            </Reveal>))}
        </ol>
      </section>

      {/* Stadium */}
      <section id="stadium" className="wrap-wide pb-20 pt-14">
        <Reveal className="flex flex-wrap overflow-hidden rounded-[22px] bg-navy text-white">
          <div className="flex flex-[1_1_420px] flex-col gap-4 p-7 sm:p-10">
            <div className="text-[11px] font-semibold tracking-[0.2em] text-eagle">THE STADIUM</div>
            <h2 className="text-[30px] font-bold leading-[1.1]">The home of football in Bo</h2>
            <p className="text-[15px] leading-relaxed text-mist">Southern Arena Stadium welcomes fans, supporters and visitors for live football in Bo, Sierra Leone, with a covered main stand, VIP seating and open stands around a floodlit pitch.</p>
            <div className="mt-1.5 flex flex-wrap gap-x-9 gap-y-3.5">
              {[["6,000", "Seating capacity"], [String(cats.length), "Ticket categories"], ["QR", "Digital entry"]].map(([n, l]) => <div key={l}><div className="text-[28px] font-extrabold text-eagle">{n}</div><div className="text-[12px] text-mist">{l}</div></div>)}
            </div>
            <Link href="/about" className="btn btn-yellow mt-2 self-start">Stadium information</Link>
          </div>
          <div className="relative min-h-[300px] flex-[1_1_420px]"><Image src="/images/main-stand.jpg" alt="The covered main stand with the Southern Arena sign and VIP seats" fill sizes="(max-width: 900px) 100vw, 50vw" className="object-cover object-[30%_50%]" /></div>
        </Reveal>
      </section>
    </>
  );
}
