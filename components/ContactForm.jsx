"use client";
import { useState } from "react";
import { api } from "@/lib/cart";
import { Notice } from "./booking";

export default function ContactForm() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(null), [done, setDone] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    const r = await api("/api/contact", { method: "POST", body: Object.fromEntries(new FormData(e.currentTarget)) });
    setBusy(false);
    if (!r.ok) setError(r.data.error); else setDone(true);
  }
  if (done) return <div className="flex flex-col items-start gap-3"><Notice tone="green">Thank you. Your message has been received and the stadium team will reply using the contact details you gave.</Notice><button type="button" className="link min-h-11" onClick={() => setDone(false)}>Send another message</button></div>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-4">
        <div className="flex-[1_1_220px]"><label className="label" htmlFor="c-name">Your name</label><input id="c-name" name="name" className="input" autoComplete="name" required minLength={2} maxLength={80} /></div>
        <div className="flex-[1_1_220px]"><label className="label" htmlFor="c-contact">Email or mobile number</label><input id="c-contact" name="contact" className="input" required minLength={5} maxLength={200} /></div>
      </div>
      <div className="flex flex-wrap gap-4">
        <div className="flex-[1_1_220px]"><label className="label" htmlFor="c-topic">What is it about?</label><select id="c-topic" name="topic" className="input"><option>Booking help</option><option>Payment problem</option><option>Tickets or QR code</option><option>Refund or cancellation</option><option>Group booking</option><option>Something else</option></select></div>
        <div className="flex-[1_1_220px]"><label className="label" htmlFor="c-ref">Booking reference (optional)</label><input id="c-ref" name="reference" className="input" placeholder="SA-" maxLength={20} /></div>
      </div>
      <div><label className="label" htmlFor="c-msg">Message</label><textarea id="c-msg" name="message" rows={5} className="input" required minLength={10} maxLength={2000} /></div>
      {error && <Notice>{error}</Notice>}
      <button type="submit" disabled={busy} className="btn btn-green btn-lg self-start">{busy ? "Sending…" : "Send Message"}</button>
    </form>
  );
}
