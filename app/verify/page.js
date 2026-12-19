import { redirect } from "next/navigation";
import Steps from "@/components/Steps";
import VerifyForm from "@/components/VerifyForm";
import { currentUser } from "@/lib/auth";
import { safeNext } from "@/lib/next";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify your account" };

export default async function VerifyPage({ searchParams }) {
  const next = safeNext((await searchParams).next);
  const user = await currentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(next)}`);
  if (user.email_verified) redirect(next);
  return <>{next.startsWith("/booking") && <Steps current={4} />}<VerifyForm email={user.email} next={next} /></>;
}
