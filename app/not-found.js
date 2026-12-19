import Link from "next/link";

export const metadata = { title: "Page not found" };
export default function NotFound() {
  return (
    <section className="wrap py-24">
      <div className="rise card mx-auto flex max-w-[620px] flex-col items-center gap-3 text-center">
        <div className="display text-[74px] text-pitch">404</div>
        <h1 className="h2">We could not find that page</h1>
        <p className="text-[15px] text-muted">The link may be old, or the match or booking may no longer be available.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-3"><Link href="/matches" className="btn btn-green">See upcoming matches</Link><Link href="/" className="btn btn-soft">Back to home</Link></div>
      </div>
    </section>
  );
}
