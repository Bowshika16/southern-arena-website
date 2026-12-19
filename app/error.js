"use client";
export default function Error({ reset }) {
  return (
    <section className="wrap py-24">
      <div className="card mx-auto flex max-w-[620px] flex-col items-center gap-3 text-center">
        <h1 className="h2">Something went wrong</h1>
        <p className="text-[15px] text-muted">The page could not be loaded. Your booking and payment are not affected. Please try again.</p>
        <button type="button" onClick={() => reset()} className="btn btn-green mt-2">Try again</button>
      </div>
    </section>
  );
}
