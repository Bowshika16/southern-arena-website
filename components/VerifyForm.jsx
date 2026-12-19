"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/cart";
import Icon from "./Icon";
import { Notice } from "./booking";

export default function VerifyForm({ email, next }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [demo, setDemo] = useState(null);

  useEffect(() => {
    let saved = null;
    try { saved = sessionStorage.getItem("sa_demo_code"); } catch {}
    if (saved) setDemo(saved); else resend(true); // signed in without a fresh code: send one
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function resend(quiet) {
    const r = await api("/api/auth/resend", { method: "POST", body: {} });
    if (!r.ok) { setError(r.data.error); return; }
    if (r.data.verified) { router.replace(next); router.refresh(); return; }
    if (r.data.demoCode) { setDemo(r.data.demoCode); try { sessionStorage.setItem("sa_demo_code", r.data.demoCode); } catch {} }
    if (!quiet) setInfo("A new code has been sent.");
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(null); setInfo(null);
    const r = await api("/api/auth/verify", { method: "POST", body: { code } });
    if (!r.ok) { setError(r.data.error); setBusy(false); return; }
    try { sessionStorage.removeItem("sa_demo_code"); } catch {}
    router.replace(next); router.refresh();
  }

  return (
    <section className="wrap py-14 md:py-20">
      <form onSubmit={submit} className="rise card mx-auto flex max-w-[560px] flex-col gap-4 sm:!p-10">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint text-pitch"><Icon name="mail" size={28} /></span>
        <h1 className="text-[25px] font-bold text-navy">Enter your verification code</h1>
        <p className="text-[15px] leading-normal text-muted">We sent a 6-digit code to <strong className="text-ink">{email}</strong>. It expires in 10 minutes.</p>
        {demo && <Notice tone="hold">Demo mode: no email service is connected yet, so your code is shown here: <strong className="text-[17px] tracking-[0.18em]">{demo}</strong></Notice>}
        <div><label className="label" htmlFor="code">Verification code</label>
          <input id="code" className="input !h-[60px] text-center !text-[25px] font-bold tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></div>
        {error && <Notice>{error}</Notice>}{info && <Notice tone="green">{info}</Notice>}
        <button type="submit" disabled={busy || code.length !== 6} className="btn btn-green btn-lg btn-block">{busy ? "Checking…" : next.startsWith("/booking") ? "Verify and Continue to Payment" : "Verify and Continue"}</button>
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[14px]">
          <button type="button" onClick={() => resend(false)} className="link min-h-11">Resend code</button>
          <button type="button" onClick={async () => { await api("/api/auth/logout", { method: "POST", body: {} }); router.replace(`/signin?next=${encodeURIComponent(next)}`); router.refresh(); }} className="link min-h-11">Use a different account</button>
        </div>
      </form>
    </section>
  );
}
