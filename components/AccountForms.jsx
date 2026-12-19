"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/cart";
import { Notice } from "./booking";

export function SignOutButton() {
  const router = useRouter();
  return <button type="button" className="btn bg-white/10 text-white hover:bg-white/20" onClick={async () => { await api("/api/auth/logout", { method: "POST", body: {} }); router.replace("/"); router.refresh(); }}>Sign Out</button>;
}

export function ProfileForm({ user }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setMsg(null);
    const r = await api("/api/customer", { method: "PATCH", body: f });
    setBusy(false);
    if (!r.ok) { setMsg(["red", r.data.error]); return; }
    setMsg(["green", r.data.user.verified ? "Your profile has been saved." : "Saved. Verify your new email address before your next booking."]);
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div><label className="label" htmlFor="p-name">Full name</label><input id="p-name" name="name" className="input" defaultValue={user.name} autoComplete="name" required minLength={2} /></div>
      <div><label className="label" htmlFor="p-email">Email address</label><input id="p-email" name="email" type="email" className="input" defaultValue={user.email} autoComplete="email" required /></div>
      <div><label className="label" htmlFor="p-phone">Mobile number</label><input id="p-phone" name="phone" type="tel" className="input" defaultValue={user.phone} autoComplete="tel" required /></div>
      {msg && <Notice tone={msg[0]}>{msg[1]}</Notice>}
      <button type="submit" disabled={busy} className="btn btn-green self-start">{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}

export function PasswordForm() {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget, f = Object.fromEntries(new FormData(form));
    if (f.newPassword !== f.confirm) { setMsg(["red", "The two new passwords do not match."]); return; }
    setBusy(true); setMsg(null);
    const r = await api("/api/customer", { method: "PATCH", body: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
    setBusy(false);
    if (!r.ok) { setMsg(["red", r.data.error]); return; }
    form.reset(); setMsg(["green", "Your password has been changed."]);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div><label className="label" htmlFor="c-cur">Current password</label><input id="c-cur" name="currentPassword" type="password" className="input" autoComplete="current-password" required /></div>
      <div><label className="label" htmlFor="c-new">New password</label><input id="c-new" name="newPassword" type="password" className="input" autoComplete="new-password" required minLength={8} /></div>
      <div><label className="label" htmlFor="c-con">Confirm new password</label><input id="c-con" name="confirm" type="password" className="input" autoComplete="new-password" required minLength={8} /></div>
      {msg && <Notice tone={msg[0]}>{msg[1]}</Notice>}
      <button type="submit" disabled={busy} className="btn btn-green self-start">{busy ? "Saving…" : "Change password"}</button>
    </form>
  );
}
