"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Icon from "./Icon";
import { useCountdown, clock } from "./PaymentForm";

/** Strip on the sample confirmation page: says it is a preview, shows the hold timer and leads to payment. */
export default function PreviewBar({ reference, holdExpiresAt, total }) {
  const router = useRouter();
  const left = useCountdown(holdExpiresAt);
  useEffect(() => { if (left === 0) router.replace(`/checkout/${reference}/status`); }, [left, reference, router]);
  return (
    <div className="bg-hold">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3.5 text-[14px]">
        <p className="flex min-w-[240px] flex-1 items-start gap-2.5 leading-normal"><Icon name="clock" size={20} /><span><strong>Preview only.</strong> This is how your confirmation will look. Your seats are held for <strong role="timer" aria-live="off" className="tabular-nums">{clock(left)}</strong>. Pay {total} to receive your real tickets.</span></p>
        <Link href={`/checkout/${reference}`} className="btn btn-green">Continue to payment <Icon name="arrow" /></Link>
      </div>
    </div>
  );
}
