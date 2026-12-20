import Link from "next/link";
import Icon from "@/components/Icon";
import PageHero from "@/components/PageHero";
import SeatingPlanView from "@/components/SeatingPlanView";
import { categoryOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Seating plan" };

export default async function SeatingPlanPage() {
  return (
    <>
      <PageHero crumb="Seating Plan" title="Stadium" accent="Seating Plan" text="See where each ticket category sits before you book. Choose a category to highlight it on the plan." image="/images/stadium-aerial.jpg" />
      <section className="wrap flex flex-col gap-8 pb-24 pt-12">
        <SeatingPlanView cats={await categoryOverview()} />
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-[22px] bg-navy px-7 py-8 text-white sm:px-10">
          <p className="max-w-[560px] text-[15px] text-mist">VIP and Covered Main Stand seats are numbered and picked on the map when you book. Availability for each section is shown on the match page.</p>
          <Link href="/matches" className="btn btn-yellow"><Icon name="ticket" />Choose a Match</Link>
        </div>
      </section>
    </>
  );
}
