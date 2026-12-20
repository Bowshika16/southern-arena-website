import Link from "next/link";
import Reveal from "@/components/Reveal";
import PageHero from "@/components/PageHero";
import { MatchRow } from "@/components/MatchBits";
import { listUpcomingMatches, listCompetitions } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Upcoming matches" };

export default async function MatchesPage({ searchParams }) {
  const sp = await searchParams;
  const competition = typeof sp.competition === "string" ? sp.competition : undefined;
  const { matches, page, pages, total } = await listUpcomingMatches({ competition, page: Number(sp.page) || 1 });
  const comps = await listCompetitions();
  const href = (c, p) => { const q = new URLSearchParams(); if (c) q.set("competition", c); if (p > 1) q.set("page", String(p)); const s = q.toString(); return s ? `/matches?${s}` : "/matches"; };

  return (
    <>
      <PageHero crumb="Matches" title="Upcoming" accent="Matches" text="Every published fixture at Southern Arena Stadium, in date order. Pick a match to see ticket categories and prices." />
      <section className="wrap flex flex-col gap-5 pb-24 pt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div role="group" aria-label="Filter by competition" className="flex flex-wrap gap-2">
            {[[undefined, "All matches"], ...comps.map((c) => [c.short, c.short])].map(([v, label]) => (
              <Link key={label} href={href(v, 1)} aria-current={competition === v ? "true" : undefined} className={`rounded-full px-5 py-2.5 text-[13px] font-semibold transition-colors ${competition === v ? "bg-pitch text-white" : "bg-panel hover:bg-line"}`}>{label}</Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
            {[["bg-pitch", "Tickets available"], ["bg-[#B86E00]", "Selling fast"], ["bg-[#5B6675]", "Sold out"], ["bg-[#B3261E]", "Cancelled"]].map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${c}`} />{l}</span>)}
          </div>
        </div>

        {matches.length === 0 ? (
          <div className="card flex flex-col items-center gap-2 py-14 text-center">
            <h2 className="text-[21px] font-bold text-navy">No upcoming matches right now</h2>
            <p className="max-w-[460px] text-[15px] text-muted">New fixtures appear here as soon as tickets go on sale. Please check back soon.</p>
            {competition && <Link href="/matches" className="btn btn-soft mt-3">Show all matches</Link>}
          </div>
        ) : matches.map((m, i) => <Reveal key={m.slug} delay={Math.min(i, 4) * 60}><MatchRow match={m} /></Reveal>)}

        {pages > 1 && (
          <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {page > 1 && <Link href={href(competition, page - 1)} className="btn btn-soft !min-h-[44px]">← Previous</Link>}
            {Array.from({ length: pages }, (_, i) => i + 1).map((p) => <Link key={p} href={href(competition, p)} aria-current={p === page ? "page" : undefined} className={`flex h-11 w-11 items-center justify-center rounded-xl font-semibold ${p === page ? "bg-navy text-white" : "bg-panel hover:bg-line"}`}>{p}</Link>)}
            {page < pages && <Link href={href(competition, page + 1)} className="btn btn-soft !min-h-[44px]">Next →</Link>}
            <span className="w-full text-center text-[12px] text-muted">{total} matches</span>
          </nav>
        )}
      </section>
    </>
  );
}
