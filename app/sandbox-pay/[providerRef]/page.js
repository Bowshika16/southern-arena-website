import { notFound, redirect } from "next/navigation";
import SandboxPay from "@/components/SandboxPay";
import { currentUser } from "@/lib/auth";
import { paymentForProvider } from "@/lib/bookings";
import { get } from "@/lib/db";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Test payment provider", robots: { index: false } };

export default async function SandboxPage({ params }) {
  const { providerRef } = await params;
  const user = await currentUser();
  if (!user) redirect("/signin");
  const p = await paymentForProvider(providerRef);
  if (!p || !await get("SELECT 1 x FROM bookings WHERE id = ? AND user_id = ?", p.booking_id, user.id)) notFound();
  if (p.status !== "initiated") redirect(`/checkout/${p.reference}/status`);
  return <SandboxPay providerRef={p.provider_ref} reference={p.reference} amount={money(p.amount)} method={p.method === "card" ? "Debit or credit card" : "Mobile money"} payer={p.payer_hint} match={p.match.title} />;
}
