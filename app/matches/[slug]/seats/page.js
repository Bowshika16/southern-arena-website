import { notFound, redirect } from "next/navigation";
import { MatchHero } from "@/components/MatchBits";
import Steps from "@/components/Steps";
import SeatSelector from "@/components/SeatSelector";
import { getMatch } from "@/lib/data";
import { config, stadium } from "@/lib/config";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Select seats" };

export default async function SeatsPage({ params }) {
  const { slug } = await params;
  const match = await getMatch(slug, { withSeats: true });
  if (!match) notFound();
  if (!match.bookable) redirect(`/matches/${slug}`); // cancelled, sold out or sales closed
  return (
    <>
      <MatchHero match={match} compact />
      <Steps current={1} />
      <SeatSelector match={match} fee={config.bookingFee} gateOpening={stadium.gateOpening} salesClose={dateTime(match.salesCloseAt)} />
    </>
  );
}
