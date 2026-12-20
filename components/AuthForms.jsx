"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/cart";
import { Notice } from "./booking";

function Field({ id, label, ...rest }) {
  return <div><label className="label" htmlFor={id}>{label}</label><input id={id} name={id} className="input" required {...rest} /></div>;
}

export default function AuthForms({ next, initial = "login", testLogin = false }) {
  const router = useRouter();
  const [mode, setMode] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(null);
  const go = (m) => { setMode(m); setError(null); setSent(null); };
  const enc = encodeURIComponent(next);

  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError(null);
    if (mode === "login") {
      const r = await api("/api/auth/login", { method: "POST", body: { identifier: f.identifier, password: f.password } });
      if (!r.ok) { setError(r.data.error); setBusy(false); return; }
      router.replace(r.data.user.verified ? next : `/verify?next=${enc}`); router.refresh();
    } else if (mode === "register") {
      if (!f.agree && !testLogin) { setError("Please accept the terms of sale and privacy policy to create an account."); setBusy(false); return; }
      const r = await api("/api/auth/register", { method: "POST", body: { name: f.name, email: f.email, phone: f.phone, password: f.password, confirm: f.confirm } });
      if (!r.ok) { setError(r.data.error); setBusy(false); return; }
      if (r.data.verified) { router.replace(next); router.refresh(); return; }
      if (r.data.demoCode) try { sessionStorage.setItem("sa_demo_code", r.data.demoCode); } catch {}
      router.replace(`/verify?next=${enc}`); router.refresh();
    } else {
      const r = await api("/api/auth/forgot", { method: "POST", body: { identifier: f.identifier } });
      setBusy(false);
      if (!r.ok) { setError(r.data.error); return; }
      setSent({ link: r.data.demoLink });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {mode !== "forgot" && (
        <div role="tablist" aria-label="Account" className="flex gap-1 rounded-[14px] bg-line p-1">
          {[["login", "Sign In"], ["register", "Create Account"]].map(([m, l]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => go(m)} className={`min-h-11 flex-1 rounded-[11px] text-[14px] font-semibold transition-colors ${mode === m ? "bg-white text-pitch" : "text-muted"}`}>{l}</button>
          ))}
        </div>
      )}
      <form key={mode} onSubmit={submit} className="rise flex flex-col gap-4" noValidate={testLogin}>
        {mode === "login" && (<>
          <div><h2 className="text-[23px] font-bold text-navy">Welcome back</h2><p className="text-[14px] text-muted">Sign in with your email or mobile number.</p></div>
          {testLogin && <Notice tone="hold"><strong>Test mode.</strong> Enter any email address and any password to continue. Nothing is checked.</Notice>}
          <Field id="identifier" label={testLogin ? "Email address" : "Email or mobile number"} type="text" autoComplete="username" placeholder="you@example.com" />
          <Field id="password" label="Password" type="password" autoComplete="current-password" required={!testLogin} />
          <button type="button" onClick={() => go("forgot")} className="link -my-1 min-h-11 self-end text-[13px]">Forgot password?</button>
        </>)}
        {mode === "register" && (<>
          <div><h2 className="text-[23px] font-bold text-navy">Create your account</h2><p className="text-[14px] text-muted">{testLogin ? "Test mode: enter any details to continue. Nothing is checked." : "It takes a minute. We will send a code to verify your email."}</p></div>
          <Field id="name" label="Full name" type="text" autoComplete="name" minLength={2} />
          <Field id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" />
          <Field id="phone" label="Mobile number" type="tel" autoComplete="tel" placeholder="+232" />
          <div className="flex flex-wrap gap-4"><div className="flex-[1_1_180px]"><Field id="password" label="Password" type="password" autoComplete="new-password" minLength={8} /></div><div className="flex-[1_1_180px]"><Field id="confirm" label="Confirm password" type="password" autoComplete="new-password" minLength={8} /></div></div>
          <p className="-mt-2 text-[12px] text-muted">Use at least 8 characters.</p>
          <label className="flex items-start gap-3 text-[13px]"><input type="checkbox" name="agree" className="mt-0.5 h-5 w-5 accent-[#087A45]" /><span>I agree to the <Link href="/contact#policy" className="link">terms of sale and refund policy</Link>.</span></label>
        </>)}
        {mode === "forgot" && (<>
          <div><h2 className="text-[23px] font-bold text-navy">Reset your password</h2><p className="text-[14px] text-muted">Enter the email or mobile number on your account and we will send you a reset link.</p></div>
          {sent ? (
            <Notice tone="green">If an account matches, a reset link is on its way. It expires in 30 minutes.
              {sent.link && <span className="mt-1 block text-ink">Demo mode (no email service connected): <Link href={sent.link} className="link">open your reset link</Link>.</span>}
            </Notice>
          ) : <Field id="identifier" label="Email or mobile number" type="text" autoComplete="username" placeholder="you@example.com" />}
        </>)}
        {error && <Notice>{error}</Notice>}
        {!(mode === "forgot" && sent) && <button type="submit" disabled={busy} className="btn btn-green btn-lg btn-block">{busy ? "One moment…" : mode === "login" ? "Sign In and Continue" : mode === "register" ? testLogin ? "Create Account and Continue" : "Create Account and Verify" : "Send Reset Link"}</button>}
        {mode === "forgot" && <button type="button" onClick={() => go("login")} className="link min-h-11 self-start">← Back to sign in</button>}
      </form>
      <p className="text-[12px] text-muted">Your password is stored securely and never shared. Need help? <Link href="/contact" className="link">Contact support</Link>.</p>
    </div>
  );
}
