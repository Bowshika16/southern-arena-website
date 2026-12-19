"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import Icon from "./Icon";

/** Pop-up asked first on the seat page: how many tickets? Seats are then picked up to that number. */
export default function TicketCountDialog({ match, plus = 8, max = 10, current = null, fromPrice, onPick, onClose }) {
  const panel = useRef(null);
  useEffect(() => {
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    panel.current?.querySelector(current ? `[data-n="${current}"]` : "[data-n]")?.focus();
    const key = (e) => {
      if (e.key === "Escape" && onClose) onClose();
      if (e.key !== "Tab") return; // keep the keyboard inside the pop-up
      const f = [...panel.current.querySelectorAll("button, a[href]")], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", key); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fade-in fixed inset-0 z-[60] flex items-end justify-center bg-navy/70 p-0 sm:items-center sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="tc-title" className="sheet-in relative flex w-full max-w-[520px] flex-col gap-5 rounded-t-[26px] bg-white p-6 sm:rounded-[26px] sm:p-8">
        {onClose && <button type="button" aria-label="Close" onClick={onClose} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-panel"><Icon name="close" size={20} /></button>}
        <div className="flex flex-col gap-1.5 pr-8">
          <span className="text-[12px] font-semibold tracking-[0.14em] text-pitch">{match.home.name.toUpperCase()} VS {match.away.name.toUpperCase()}</span>
          <h2 id="tc-title" className="text-[27px] font-bold leading-tight text-navy">How many tickets?</h2>
          <p className="text-[14px] text-muted">Choose the number of seats you need. You then pick that many seats on the stadium map.</p>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {Array.from({ length: plus }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" data-n={n} onClick={() => onPick(n)} aria-label={n === plus ? `${plus} or more tickets, up to ${max}` : `${n} ${n === 1 ? "ticket" : "tickets"}`}
              className={`tc-num flex h-[68px] items-center justify-center rounded-2xl text-[22px] font-bold transition-[transform,background-color,color] duration-150 sm:h-[76px] ${current === n ? "bg-navy text-white" : "bg-panel text-navy hover:bg-pitch hover:text-white"}`}>{n === plus ? `${plus}+` : n}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13px] text-muted">
          <span>{fromPrice ? `Tickets from ${fromPrice} each. ` : ""}{plus}+ means {plus} to {max} tickets.</span>
          {!onClose && <Link href="/matches" className="link flex min-h-9 items-center gap-1.5"><Icon name="back" size={15} />Back to matches</Link>}
        </div>
      </div>
    </div>
  );
}
