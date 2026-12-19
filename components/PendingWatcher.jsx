"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/cart";

/** Asks the server every few seconds whether the provider has answered. */
export default function PendingWatcher({ reference }) {
  const router = useRouter();
  const [checked, setChecked] = useState(0);
  useEffect(() => {
    const t = setInterval(async () => {
      const r = await api(`/api/bookings/${reference}`);
      setChecked((n) => n + 1);
      if (!r.ok) return;
      const b = r.data.booking;
      if (b.status === "confirmed") router.replace(`/bookings/${reference}/confirmation`);
      else if (b.view !== "payment_pending") router.refresh();
    }, 5000);
    return () => clearInterval(t);
  }, [reference, router]);
  return <div role="status" className="flex items-center gap-2.5 rounded-xl bg-warn px-4 py-3 text-[14px] font-medium text-warn-ink"><span className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-[#B86E00]" />Checking with the payment provider{checked > 0 ? ` · checked ${checked} ${checked === 1 ? "time" : "times"}` : ""}</div>;
}
