"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, readCart, clearCart } from "@/lib/cart";
import { Loading, Notice } from "./booking";

/** Turns the basket into a real booking on the server, which checks stock and starts the hold. */
export default function StartBooking({ preview = false }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const cart = readCart();
      if (!cart.slug || !Object.values(cart.qty || {}).some((n) => n > 0)) { router.replace("/matches"); return; }
      const r = await api("/api/bookings", { method: "POST", body: { slug: cart.slug, quantities: cart.qty, seats: cart.seats || {}, names: cart.names, contactEmail: cart.email, contactPhone: cart.phone } });
      if (r.ok) { clearCart(); router.replace(preview ? `/bookings/${r.data.reference}/preview` : `/checkout/${r.data.reference}`); return; }
      if (r.status === 401) { router.replace("/signin?next=/booking/start"); return; }
      if (r.data.code === "unverified") { router.replace("/verify?next=/booking/start"); return; }
      if (r.data.code === "payment_pending" && r.data.reference) { router.replace(`/checkout/${r.data.reference}/status`); return; }
      setError({ message: r.data.error || "We could not hold your tickets.", slug: cart.slug });
    })();
  }, [router, preview]);

  if (!error) return <Loading label="Checking availability and holding your tickets" />;
  return (
    <section className="wrap py-16">
      <div className="card mx-auto flex max-w-[640px] flex-col gap-4">
        <h1 className="h2">We could not hold your tickets</h1>
        <Notice>{error.message}</Notice>
        <div className="flex flex-wrap gap-3"><Link href={`/matches/${error.slug}/seats`} className="btn btn-green">Change my selection</Link><Link href="/matches" className="btn btn-soft">Other matches</Link></div>
      </div>
    </section>
  );
}
