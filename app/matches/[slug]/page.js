import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import StadiumMap from "@/components/StadiumMap";
import { MatchHero, StateChip } from "@/components/MatchBits";
import { getMatch } from "@/lib/data";
import { config, stadium } from "@/lib/config";
import { dateLong, timeShort, dateTime, money } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const m = await getMatch((await params).slug);
  return { title: m ? `${m.title} · ${dateLong(m.kickoffAt)}` : "Match not found" };
}

const CLOSED = {
  cancelled: ["chip-red", "MATCH CANCELLED", "This match will not take place", "Tickets cannot be booked. If you already hold tickets, see the refund and cancellation policy.", "/contact#policy", "Refund and cancellation policy", "bg-danger"],
  sales_closed: ["chip-grey", "SALES CLOSED", "Online sales have closed", "Online booking for this match has ended. See other upcoming matches.", "/matches", "Upcoming matches", "bg-panel"],
  past: ["chip-grey", "MATCH PLAYED", "This match has been played", "See what is coming up next at Southern Arena Stadium.", "/matches", "Upcoming matches", "bg-panel"],
  sold_out: ["chip-grey", "SOLD OUT", "All categories are sold out", "There are no tickets left for this match. See other upcoming matches.", "/matches", "Upcoming matches", "bg-panel"],
};

export default async function MatchDetails({ params }) {
  const { slug } = await params;
  const match = await getMatch(slug);
  if (!match) notFound();
  const closed = CLOSED[match.state];

  return (
    <>
      <MatchHero match={match}>
        <div className="text-[12px] text-mist"><Link href="/" className="hover:text-white">Home</Link> / <Link href="/matches" className="hover:text-white">Matches</Link> / {match.title}</div>
      </MatchHero>

      <section className="wrap flex flex-wrap items-start gap-8 pb-24 pt-12">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-9">
          {match.description && (
            <Reveal className="flex flex-col gap-3"><h2 className="text-[23px] font-bold text-navy">About this match</h2><p className="max-w-[64ch] text-[15px] leading-relaxed text-muted">{match.description}</p></Reveal>
          )}
          <Reveal className="card flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-[23px] font-bold text-navy">Tickets for this match</h2><span className="text-[13px] text-muted">Prices are per ticket</span></div>
            <ul className="flex flex-col gap-2.5">
              {match.categories.map((c) => (
                <li key={c.id} className={`tile flex flex-wrap items-center gap-x-5 gap-y-2.5 !py-[18px] ${c.soldOut ? "text-[#5B6675]" : ""}`}>
                  <span aria-hidden="true" className="h-11 w-3.5 shrink-0 rounded-full" style={{ background: c.soldOut ? "#C9D4CD" : c.color }} />
                  <span className="min-w-0 flex-[999_1_240px]"><span className="block text-[17px] font-bold">{c.name}</span><span className="text-[13px] text-muted">{c.description}</span></span>
                  <span className="text-[17px] font-bold">{money(c.price)}</span>
                  <span className="flex w-[150px] justify-end">
                    {c.soldOut ? <span className="chip chip-grey">Sold out</span> : c.low ? <span className="chip chip-amber">Only {c.available} left</span> : <span className="chip chip-green">{c.available.toLocaleString("en-US")} available</span>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[12px] text-muted">A booking fee of {money(config.bookingFee)} per ticket is added and shown before you pay. Sold-out categories cannot be booked.</p>
          </Reveal>
          <Reveal className="flex flex-col gap-3">
            <h2 className="text-[23px] font-bold text-navy">Where each category sits</h2>
            <div className=""><StadiumMap cats={match.categories} interactive={false} /></div>
            <p className="text-[12px] text-muted">Every seat is numbered. On the next step you choose a block and pick your exact seats.</p>
          </Reveal>
        </div>

        <aside className="flex flex-[1_1_340px] flex-col gap-5 lg:sticky lg:top-[100px]">
          {closed ? (
            <div className={`flex flex-col gap-2.5 rounded-[20px] p-8 ${closed[6]}`}>
              <span className={`chip self-start bg-white ${closed[0]}`}>{closed[1]}</span>
              <h2 className="text-[19px] font-bold">{closed[2]}</h2><p className="text-[14px] leading-normal text-muted">{closed[3]}</p>
              <Link href={closed[4]} className="link flex items-center gap-1.5 py-2">{closed[5]} <Icon name="arrow" size={18} /></Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5 rounded-[20px] bg-navy p-8 text-white">
              <div className="text-[14px] text-mist">Tickets from<strong className="block text-[32px] font-extrabold leading-tight text-white">{money(match.fromPrice)}</strong></div>
              <div><StateChip match={match} /></div>
              <Link href={`/matches/${match.slug}/seats`} className="btn btn-yellow btn-lg btn-block"><Icon name="ticket" size={22} />Select Seats <Icon name="arrow" /></Link>
              <p className="text-[12px] leading-normal text-mist">You can choose tickets as a guest. You sign in or register before payment.</p>
            </div>
          )}
          <div className="card flex flex-col gap-3.5">
            <h2 className="text-[18px] font-bold text-navy">Match information</h2>
            <dl className="flex flex-col gap-3 text-[14px]">
              {[["Competition", match.competitionShort], ["Date", dateLong(match.kickoffAt)], ["Kickoff", timeShort(match.kickoffAt)], ["Venue", match.venue], ["Gates open", stadium.gateOpening], ["Online sales close", dateTime(match.salesCloseAt)]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
              ))}
            </dl>
          </div>
        </aside>
      </section>
    </>
  );
}
