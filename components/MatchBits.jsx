import Link from "next/link";
import Image from "next/image";
import Crest from "./Crest";
import Icon from "./Icon";
import { dateLong, timeShort, dateParts, money } from "@/lib/format";

export function Teams({ match, size = 44, ring, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${className}`}>
      <span className="flex items-center gap-3"><Crest team={match.home} size={size} ring={ring} />{match.home.name}</span>
      <span className="text-[0.7em] font-bold text-eagle">VS</span>
      <span className="flex items-center gap-3"><Crest team={match.away} size={size} ring={ring} />{match.away.name}</span>
    </div>
  );
}

const STATE = {
  cancelled: ["Match cancelled", "chip-red"], sold_out: ["Sold out", "chip-grey"], sales_closed: ["Sales closed", "chip-grey"], past: ["Match played", "chip-grey"],
};
export function StateChip({ match }) {
  if (match.state !== "on_sale") { const [t, c] = STATE[match.state]; return <span className={`chip ${c}`}>{t}</span>; }
  return match.sellingFast ? <span className="chip chip-amber">Selling fast</span> : <span className="chip chip-green">Tickets available</span>;
}

/** Navy banner with the match title, used on the booking pages. */
export function MatchHero({ match, children, compact = false }) {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <Image src="/images/main-stand.jpg" alt="" fill sizes="100vw" className="object-cover object-[50%_30%]" priority />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,27,50,0.96)_0%,rgba(7,27,50,0.86)_55%,rgba(7,27,50,0.5)_100%)]" />
      <div className={`wrap relative flex flex-col gap-3 ${compact ? "py-6" : "py-9 md:py-10"}`}>
        {children}
        <div className="rise flex items-center gap-2 text-[15px] font-semibold text-eagle"><Icon name="ball" size={22} stroke={1.6} />{match.competition}</div>
        <h1 className="rise text-[clamp(23px,3.52vw,39px)] font-bold leading-tight" style={{ "--d": "60ms" }}><Teams match={match} size={compact ? 44 : 54} ring="#FFFFFF" /></h1>
        <div className="rise flex flex-wrap gap-x-7 gap-y-2 text-[15px]" style={{ "--d": "120ms" }}>
          <span className="flex items-center gap-2.5"><Icon name="calendar" color="#FFD900" />{dateLong(match.kickoffAt)}</span>
          <span className="flex items-center gap-2.5"><Icon name="clock" color="#FFD900" />Kickoff {timeShort(match.kickoffAt)}</span>
          <span className="flex items-center gap-2.5"><Icon name="pin" color="#FFD900" />{match.venue}</span>
        </div>
      </div>
    </section>
  );
}

/** Card used on the home page. */
export function MatchCard({ match }) {
  return (
    <article className="lift card flex h-full flex-col gap-4 !p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`chip text-white ${match.competitionShort === "FA Cup" ? "bg-sky" : "bg-pitch"}`}>{match.competitionShort}</span>
        <span className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[12px] font-medium"><Icon name="calendar" size={16} color="#3D4A5C" />{dateLong(match.kickoffAt)} · {timeShort(match.kickoffAt)}</span>
      </div>
      <Teams match={match} className="text-[16px] font-semibold leading-tight" />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <span className="flex items-center gap-1.5"><Icon name="pin" size={18} />{match.venue}</span>
        {match.fromPrice != null && match.bookable ? <span className="font-medium text-pitch">From <strong className="text-[18px] font-bold">{money(match.fromPrice)}</strong></span> : <StateChip match={match} />}
      </div>
      {match.bookable
        ? <Link href={`/matches/${match.slug}/seats`} className="btn btn-green btn-block"><Icon name="ticket" size={22} />Book Tickets <Icon name="arrow" /></Link>
        : <Link href={`/matches/${match.slug}`} className="btn btn-soft btn-block">View match</Link>}
    </article>
  );
}

/** Row used on the Matches page. */
export function MatchRow({ match }) {
  const d = dateParts(match.kickoffAt);
  const closed = !match.bookable;
  return (
    <article className="lift flex flex-wrap overflow-hidden rounded-[18px] bg-panel">
      <div className={`flex w-full flex-row items-center justify-center gap-3 px-3 py-3 leading-none text-white sm:w-[112px] sm:flex-col sm:gap-1 sm:py-5 ${match.state === "cancelled" ? "bg-[#5B6675]" : "bg-navy"}`}>
        <span className="text-[11px] font-semibold tracking-[0.12em]">{d.dow}</span><span className="text-[32px] font-extrabold text-eagle">{d.day}</span><span className="text-[11px] font-semibold tracking-[0.12em]">{d.mon}</span>
      </div>
      <div className="flex min-w-0 flex-[999_1_380px] flex-col gap-2.5 p-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-muted">
          <span className={`chip text-white ${match.competitionShort === "FA Cup" ? "bg-sky" : "bg-pitch"}`}>{match.competitionShort}</span>
          <span>Kickoff {timeShort(match.kickoffAt)}</span><span aria-hidden="true">·</span><span>{match.venue}</span>
        </div>
        <Teams match={match} className={`text-[18px] font-bold ${closed ? "text-[#5B6675]" : "text-navy"}`} />
        <div><StateChip match={match} /></div>
      </div>
      <div className="flex flex-[1_1_220px] flex-col justify-center gap-2 p-5 sm:px-6">
        {match.bookable ? (
          <>
            <div className="text-[13px] text-muted">Tickets from <strong className="text-[19px] font-bold text-pitch">{money(match.fromPrice)}</strong></div>
            <Link href={`/matches/${match.slug}/seats`} className="btn btn-green btn-block">Book Tickets <Icon name="arrow" /></Link>
          </>
        ) : (
          <>
            <p className="text-[12px] leading-snug text-muted">{match.state === "cancelled" ? "This match will not take place. Booking is closed." : match.state === "sold_out" ? "All categories are sold out for this match." : "Online sales for this match have closed."}</p>
            <Link href={`/matches/${match.slug}`} className="btn btn-soft btn-block !min-h-[44px] !text-[13px]">View match</Link>
          </>
        )}
      </div>
    </article>
  );
}
