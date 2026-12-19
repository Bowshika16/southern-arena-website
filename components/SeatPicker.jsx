"use client";
import { useEffect, useRef } from "react";
import Icon from "./Icon";
import { BLOCKS, FILL, PER, ROWS, freeInBlock, mineInBlock } from "./StadiumMap";
import { rowName, money } from "@/lib/format";

/**
 * The seat picker for one block: a large grid of numbered seats.
 * Row A is nearest the pitch and is drawn at the bottom, next to the pitch bar.
 */
export default function SeatPicker({ blockKey, cat, mine = [], onToggle, onBlock, onBack }) {
  const block = BLOCKS.find((b) => b.key === blockKey);
  const siblings = BLOCKS.filter((b) => b.cat === block.cat).sort((a, b) => a.n - b.n);
  const size = cat.row_size, gone = new Set(cat.taken || []), chosen = new Set(mine);
  const scroller = useRef(null);
  useEffect(() => { if (scroller.current) scroller.current.scrollLeft = 0; }, [blockKey]);
  const here = mineInBlock(block, cat, mine);

  return (
    <div key={blockKey} className="rise flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <button type="button" onClick={onBack} className="btn btn-dark !min-h-[44px] !px-4 !text-[14px]"><Icon name="back" size={18} />Back to stadium</button>
        <div className="sm:text-right"><h2 className="text-[22px] font-bold leading-tight text-navy">{cat.name} · Block {block.n}</h2><div className="text-[14px] text-muted">{block.stand} · {money(cat.price)} per seat · {freeInBlock(block, cat)} seats free here</div></div>
      </div>

      <div role="tablist" aria-label={`${cat.name} blocks`} className="flex flex-wrap gap-1.5">
        {siblings.map((b) => {
          const n = mineInBlock(b, cat, mine), free = freeInBlock(b, cat), on = b.key === blockKey;
          return (
            <button key={b.key} type="button" role="tab" aria-selected={on} aria-label={`Block ${b.n}, ${free} seats free`} onClick={() => onBlock(b.key)}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${on ? "bg-navy text-white" : "bg-panel hover:bg-line"}`}>
              Block {b.n}{siblings.length <= 6 && <span className={on ? "text-mist" : "text-muted"}>{free} free</span>}
              {n > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-eagle px-1 text-[11px] font-extrabold text-ink">{n}</span>}
            </button>
          );
        })}
      </div>

      <div ref={scroller} className="seatgrid-scroll overflow-x-auto pb-2 pt-1">
        <div className="seatgrid" role="group" aria-label={`Seats in ${cat.name} block ${block.n}`}>
          <div className="seatgrid-note">Back of the stand</div>
          {Array.from({ length: ROWS }, (_, k) => ROWS - 1 - k).map((r) => (
            <div key={r} className="seatgrid-row" style={{ "--r": r }}>
              <span className="seatgrid-letter" aria-hidden="true">{rowName(r)}</span>
              {Array.from({ length: PER }, (_, k) => {
                const idx = r * size + block.col0 + k, num = block.col0 + k + 1, off = gone.has(idx), on = chosen.has(idx);
                return (
                  <button key={k} type="button" disabled={off} aria-pressed={on} onClick={() => onToggle(idx)}
                    aria-label={`Row ${rowName(r)} seat ${num}${off ? ", not available" : on ? ", selected. Press to remove" : ", free. Press to select"}`}
                    title={off ? `Row ${rowName(r)} · Seat ${num} · not available` : `Row ${rowName(r)} · Seat ${num} · ${money(cat.price)}`}
                    className={`seat ${off ? "is-off" : on ? "is-on" : ""}`} style={{ "--seat": FILL[cat.id] }}>
                    {on ? <Icon name="check" size={16} stroke={3.5} /> : off ? "" : num}
                  </button>
                );
              })}
              <span className="seatgrid-letter" aria-hidden="true">{rowName(r)}</span>
            </div>
          ))}
          <div className="seatgrid-pitch"><Icon name="ball" size={16} stroke={1.8} />PITCH IS THIS SIDE · Row A is the front row</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[14px]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span className="flex items-center gap-2"><i aria-hidden="true" className="seat !h-6 !w-6 !cursor-default" style={{ "--seat": FILL[cat.id] }} />Free</span>
          <span className="flex items-center gap-2"><i aria-hidden="true" className="seat is-on !h-6 !w-6 !scale-100 !cursor-default"><Icon name="check" size={12} stroke={3.5} /></i>Your seat</span>
          <span className="flex items-center gap-2"><i aria-hidden="true" className="seat is-off !h-6 !w-6" />Taken</span>
        </div>
        <span aria-live="polite" className={`rounded-full px-4 py-2 font-semibold ${here ? "bg-eagle text-ink" : "bg-panel text-muted"}`}>{here ? `${here} ${here === 1 ? "seat" : "seats"} selected in this block` : "Tap a seat to select it"}</span>
      </div>
    </div>
  );
}
