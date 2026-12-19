"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/cart";
import Icon from "./Icon";
import { Notice } from "./booking";

export default function ResetForm({ token }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(null), [done, setDone] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError(null);
    const r = await api("/api/auth/reset", { method: "POST", body: { token, password: f.password, confirm: f.confirm } });
    setBusy(false);
    if (!r.ok) setError(r.data.error); else setDone(true);
  }
  return (
    <section className="wrap py-14 md:py-20">
      <form onSubmit={submit} className="rise card mx-auto flex max-w-[560px] flex-col gap-4 sm:!p-10">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mint text-pitch"><Icon name="lock" size={28} /></span>
        <h1 className="text-[25px] font-bold text-navy">Set a new password</h1>
        {done ? (<><Notice tone="green">Your password has been changed.</Notice><Link href="/signin" className="btn btn-green btn-lg btn-block">Sign In</Link></>) : !token ? (
          <><Notice>This reset link is missing its code. Request a new one.</Notice><Link href="/signin" className="btn btn-soft">Back to sign in</Link></>
        ) : (<>
          <p className="text-[15px] leading-normal text-muted">Choose a new password for your account. Use at least 8 characters.</p>
          <div><label className="label" htmlFor="password">New password</label><input id="password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} required /></div>
          <div><label className="label" htmlFor="confirm">Confirm new password</label><input id="confirm" name="confirm" type="password" className="input" autoComplete="new-password" minLength={8} required /></div>
          {error && <Notice>{error}</Notice>}
          <button type="submit" disabled={busy} className="btn btn-green btn-lg btn-block">{busy ? "Saving…" : "Save Password"}</button>
        </>)}
      </form>
    </section>
  );
}
