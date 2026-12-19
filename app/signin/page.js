import Image from "next/image";
import { redirect } from "next/navigation";
import Steps from "@/components/Steps";
import AuthForms from "@/components/AuthForms";
import Icon from "@/components/Icon";
import { currentUser } from "@/lib/auth";
import { safeNext } from "@/lib/next";
import { config } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in or create an account" };

export default async function SignInPage({ searchParams }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const user = await currentUser();
  if (user) redirect(user.email_verified ? next : `/verify?next=${encodeURIComponent(next)}`);
  const booking = next.startsWith("/booking");
  return (
    <>
      {booking && <Steps current={4} />}
      <section className="wrap py-12 md:py-16">
        <div className="flex flex-wrap overflow-hidden rounded-3xl bg-panel">
          <div className="relative min-h-[300px] flex-[1_1_400px] bg-navy text-white">
            <Image src="/images/stand-side.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 45vw" className="object-cover" />
            <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,27,50,0.72),rgba(7,27,50,0.96))]" />
            <div className="relative flex h-full flex-col justify-end gap-4 p-8 md:p-10">
              <div className="text-[11px] font-semibold tracking-[0.2em] text-eagle">YOUR STADIUM ACCOUNT</div>
              <h1 className="display text-[clamp(32px,4.05vw,46px)]">Match day starts <span className="text-eagle">here</span></h1>
              <p className="text-[16px] leading-normal text-white/90">{booking ? "Sign in or create an account to pay for your booking and keep every ticket in one place." : "Sign in to see your bookings and digital tickets."}</p>
              <ul className="flex flex-col gap-2 text-[14px]">
                {["Digital QR tickets for stadium entry", "Upcoming and previous bookings", "Download tickets as PDF any time"].map((t) => <li key={t} className="flex items-center gap-2.5"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-eagle text-ink"><Icon name="check" size={14} stroke={3} /></span>{t}</li>)}
              </ul>
              <p className="text-[12px] text-mist">Just browsing? You can view all matches without an account.</p>
            </div>
          </div>
          <div className="flex-[1_1_420px] p-6 sm:p-10"><AuthForms testLogin={config.testLogin} next={next} initial={sp.mode === "register" ? "register" : "login"} /></div>
        </div>
      </section>
    </>
  );
}
