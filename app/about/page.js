import Link from "next/link";
import Image from "next/image";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import Marquee from "@/components/Marquee";
import PageHero from "@/components/PageHero";
import { stadium } from "@/lib/config";

export const metadata = { title: "About us" };

const FACTS = [["6,000", "Seating capacity"], ["1,500", "Covered main stand seats"], ["500", "VIP seats"], ["3,500", "General admission seats"], ["500", "Group section seats"]];
const PHOTOS = [["/images/main-stand.jpg", "The covered main stand with the Southern Arena sign"], ["/images/stadium-aerial.jpg", "Southern Arena Stadium seen from above"], ["/images/stand-side.jpg", "The stands seen from the side of the pitch"], ["/images/stadium-night.jpg", "The stadium under floodlights"]];

export default function AboutPage() {
  return (
    <>
      <PageHero crumb="About Us" title="The home of football" accent="in Bo" text="Southern Arena Stadium is a 6,000-seat football ground in Bo, Sierra Leone, hosting league and cup matches for fans, supporters and visitors." image="/images/stadium-aerial.jpg" />
      <section className="wrap flex flex-col gap-14 pb-10 pt-12">
        <Reveal className="flex flex-wrap items-center gap-8">
          <div className="flex flex-[1_1_380px] flex-col gap-3.5">
            <h2 className="h2">About the stadium</h2><div aria-hidden="true" className="rule bg-eagle" />
            <p className="text-[15px] leading-relaxed text-muted">The stadium has a covered main stand with a VIP block at its centre, open stands around the rest of the pitch and floodlights for evening kickoffs. Its colours take after the Sierra Leone flag: green, white and blue.</p>
            <p className="text-[15px] leading-relaxed text-muted">This website is the official place to book match tickets. Tickets are digital: you pay online and show a QR code at the gate.</p>
          </div>
          <div className="relative min-h-[300px] flex-[1_1_420px] overflow-hidden rounded-[20px]"><Image src="/images/main-stand.jpg" alt="The covered main stand with the Southern Arena sign" fill sizes="(max-width: 900px) 100vw, 50vw" className="object-cover object-[30%_50%]" /></div>
        </Reveal>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {FACTS.map(([n, l], i) => <Reveal key={l} delay={i * 60} className="card !p-6"><div className="text-[30px] font-extrabold leading-none text-pitch">{n}</div><div className="mt-1.5 text-[13px] text-muted">{l}</div></Reveal>)}
        </div>
      </section>

      <section aria-label="Stadium photos" className="py-6">
        <Marquee seconds={60} label="Stadium photos">
          {PHOTOS.map(([src, alt]) => <div key={src} className="relative mx-2.5 h-[220px] w-[380px] shrink-0 overflow-hidden rounded-[18px] sm:h-[260px] sm:w-[520px]"><Image src={src} alt={alt} fill sizes="520px" className="object-cover" /></div>)}
        </Marquee>
      </section>

      <section className="wrap flex flex-col gap-10 pb-24 pt-10">
        <div className="grid gap-5 md:grid-cols-3">
          {[["pin", "Finding us", `Southern Arena Stadium, ${stadium.address}, ${stadium.location}.`], ["clock", "Match days", `Gates open: ${stadium.gateOpening}. Have your QR tickets ready on your phone before you reach the gate.`], ["headset", "Support", `${stadium.supportPhone} · ${stadium.supportEmail}. Hours: ${stadium.supportHours}.`]].map(([i, t, d], n) => (
            <Reveal key={t} delay={n * 70} className="card"><Icon name={i} size={34} stroke={1.6} color="#087A45" /><h3 className="mb-1.5 mt-3 text-[18px] font-semibold">{t}</h3><p className="text-[13px] leading-relaxed text-muted">{d}</p></Reveal>
          ))}
        </div>
        <Reveal className="flex flex-wrap items-center justify-between gap-5 rounded-[22px] bg-navy px-7 py-9 text-white sm:px-10">
          <div><h2 className="text-[25px] font-bold">See you at the next match</h2><p className="text-[15px] text-mist">Browse fixtures and book in a few steps.</p></div>
          <div className="flex flex-wrap gap-3"><Link href="/matches" className="btn btn-yellow btn-lg"><Icon name="ticket" size={22} />Book Tickets</Link><Link href="/seating-plan" className="btn btn-lg bg-white/10 text-white hover:bg-white/20">Seating plan</Link></div>
        </Reveal>
      </section>
    </>
  );
}
