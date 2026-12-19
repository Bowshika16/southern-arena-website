"use client";
import { useState } from "react";
import { api } from "@/lib/cart";
import Icon from "./Icon";
import { Notice } from "./booking";

export default function SandboxPay({ providerRef, reference, amount, method, payer, match }) {
  const [busy, setBusy] = useState(null), [error, setError] = useState(null);
  async function finish(outcome) {
    setBusy(outcome); setError(null);
    const r = await api("/api/sandbox/complete", { method: "POST", body: { providerRef, outcome } });
    if (!r.ok) { setError(r.data.error); setBusy(null); return; }
    window.location.assign(outcome === "succeeded" ? `/bookings/${reference}/confirmation` : `/checkout/${reference}/status`);
  }
  return (
    <section className="bg-panel py-14">
      <div className="wrap">
        <div className="rise mx-auto flex max-w-[520px] flex-col gap-4 rounded-[20px] bg-white p-7 sm:p-9">
          <span className="chip chip-amber self-start">TEST PAYMENT PROVIDER</span>
          <h1 className="text-[23px] font-bold text-navy">Approve this payment?</h1>
          <p className="text-[13px] leading-normal text-muted">This page stands in for the mobile money or card provider until the stadium’s merchant account is connected. No real money moves.</p>
          <dl className="flex flex-col gap-2.5 rounded-[14px] bg-panel p-5 text-[14px]">
            {[["Merchant", "Southern Arena Stadium"], ["For", match], ["Booking reference", reference], ["Method", payer ? `${method} · ${payer}` : method]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
            <div className="mt-1 flex justify-between gap-4 text-[19px] font-bold text-pitch"><dt>Amount</dt><dd>{amount}</dd></div>
          </dl>
          {error && <Notice>{error}</Notice>}
          <button type="button" disabled={!!busy} onClick={() => finish("succeeded")} className="btn btn-green btn-lg btn-block"><Icon name="check" />{busy === "succeeded" ? "Confirming…" : "Approve payment"}</button>
          <button type="button" disabled={!!busy} onClick={() => finish("failed")} className="btn btn-soft btn-block">Decline payment</button>
          <button type="button" disabled={!!busy} onClick={() => finish("pending")} className="btn btn-soft btn-block">Leave it pending (provider has not answered)</button>
        </div>
      </div>
    </section>
  );
}
