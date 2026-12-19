"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Stadium map with large, clearly named blocks, drawn to the real layout of Southern Arena:
 * covered main stand along one touchline (VIP in the centre), an open stand opposite (Group Section
 * in the centre) and an open stand behind each goal, with a floodlight at each open corner.
 *
 * Every block holds 25 x 10 numbered seats. You choose a block here, then your exact seats in the
 * seat picker (SeatPicker.jsx).
 */

export const PER = 25, ROWS = 10;
export const FILL = { vip: "#C99700", cov: "#0072CE", ga: "#087A45", grp: "#0E7C86" };
const ROW_SIZE = { vip: 50, cov: 150, ga: 350, grp: 50 };
const BX = (i) => 120 + i * 96; // left edge of block i in the two long stands (88 wide, 8 gap)

/** All 24 blocks. `col0` is the first seat number (minus one) of the block within its category's rows. */
export const BLOCKS = [];
for (let i = 0; i < 8; i++) {
  const mid = i === 3 || i === 4;
  BLOCKS.push({ key: `m${i}`, cat: mid ? "vip" : "cov", stand: "Main Stand (covered)", n: mid ? i - 2 : i < 3 ? i + 1 : i - 1, col0: mid ? (i - 3) * PER : i < 3 ? i * PER : 75 + (i - 5) * PER, x: BX(i), y: 48, w: 88, h: 112 });
  BLOCKS.push({ key: `o${i}`, cat: mid ? "grp" : "ga", stand: "Opposite Stand", n: mid ? i - 2 : i < 3 ? i + 5 : i + 3, col0: mid ? (i - 3) * PER : i < 3 ? 100 + i * PER : 175 + (i - 5) * PER, x: BX(i), y: 480, w: 88, h: 112 });
}
for (let k = 0; k < 4; k++) {
  BLOCKS.push({ key: `w${k}`, cat: "ga", stand: "Goal End Stand (left)", n: k + 1, col0: k * PER, x: 120, y: 192 + k * 66, w: 108, h: 58 });
  BLOCKS.push({ key: `e${k}`, cat: "ga", stand: "Goal End Stand (right)", n: k + 11, col0: 250 + k * PER, x: 772, y: 192 + k * 66, w: 108, h: 58 });
}
const LETTER = { vip: "V", cov: "C", ga: "G", grp: "P" };
for (const b of BLOCKS) b.code = `${LETTER[b.cat]}${b.n}`;
const SHORT = { vip: "VIP", cov: "Covered", ga: "General", grp: "Group" };

const sizeOf = (cat, id) => cat?.row_size || ROW_SIZE[id];
const inBlock = (b, size) => (i) => i % size >= b.col0 && i % size < b.col0 + PER;

/** Free seats left in one block. */
export function freeInBlock(block, cat) {
  if (!cat || cat.soldOut) return 0;
  return PER * ROWS - (cat.taken || []).filter(inBlock(block, sizeOf(cat, block.cat))).length;
}
/** How many of the customer's seats are in one block. */
export const mineInBlock = (block, cat, mine = []) => (cat ? mine.filter(inBlock(block, sizeOf(cat, block.cat))).length : 0);

export default function StadiumMap({ cats = [], picked = {}, highlight = null, interactive = true, prices = true, onBlock }) {
  const box = useRef(null);
  const [w, setW] = useState(900);
  const [live, setLive] = useState(false); // the map plays its entrance once it scrolls into view
  useEffect(() => {
    const el = box.current;
    if (!("IntersectionObserver" in window)) { setLive(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setLive(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const el = box.current, fit = () => el.clientWidth > 0 && setW(el.clientWidth);
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const px = w / 860, fs = (screenPx, max = 60) => Math.min(max, screenPx / px); // text keeps its size on screen
  const narrow = w < 560;
  const by = Object.fromEntries(cats.map((c) => [c.id, c]));
  const dim = (cat) => (highlight && highlight !== cat ? 0.28 : 1);
  const T = { fontFamily: "var(--font-outfit), sans-serif", textAnchor: "middle", pointerEvents: "none" };
  const caption = (cat, x, y, fill, rotate) => {
    const c = by[cat]; if (!c) return null;
    return <text key={`${cat}${x}${y}`} {...T} x={x} y={y} transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined} dominantBaseline="central" fontSize={fs(12, 26)} fontWeight="700" fill={fill} style={{ opacity: dim(cat), transition: "opacity .25s" }}>{narrow ? SHORT[cat] : c.name}{c.soldOut ? " · Sold out" : prices && !narrow ? ` · SLE ${c.price}` : ""}</text>;
  };

  return (
    <div ref={box} className={`w-full select-none ${live ? "sm-live" : "sm-wait"}`}>
      <svg viewBox="70 0 860 640" className="block h-auto w-full" role="group" aria-label="Map of Southern Arena Stadium. Choose a block to pick your seats.">
        {/* roof of the covered main stand, and the name bars of the other stands */}
        <g className="sm-bar" style={{ "--dx": "0px", "--dy": "-14px" }}>
          <rect x="112" y="4" width="776" height="36" rx="9" fill="#0A4C8F" />
          {caption("cov", 260, 22, "#FFFFFF")}{caption("vip", 500, 22, "#FFD900")}{caption("cov", 740, 22, "#FFFFFF")}
        </g>
        <g className="sm-bar" style={{ "--dx": "0px", "--dy": "14px" }}>
          <rect x="112" y="600" width="776" height="36" rx="9" fill="#E6ECE8" />
          {caption("ga", 260, 618, "#171717")}{caption("grp", 500, 618, "#171717")}{caption("ga", 740, 618, "#171717")}
        </g>
        <g className="sm-bar" style={{ "--dx": "-14px", "--dy": "0px" }}><rect x="76" y="192" width="36" height="256" rx="9" fill="#E6ECE8" />{caption("ga", 94, 320, "#171717", -90)}</g>
        <g className="sm-bar" style={{ "--dx": "14px", "--dy": "0px" }}><rect x="888" y="192" width="36" height="256" rx="9" fill="#E6ECE8" />{caption("ga", 906, 320, "#171717", 90)}</g>

        {/* pitch */}
        <g className="sm-pitch">
          <rect x="240" y="180" width="520" height="280" rx="8" fill="#D5DDD8" />
          <rect x="252" y="192" width="496" height="256" fill="#2E9B4B" />
          <g fill="#278C43">{[1, 3, 5, 7].map((i) => <rect key={i} x={252 + i * 62} y="192" width="62" height="256" />)}</g>
          <g className="sm-lines" fill="none" stroke="#FFFFFF" strokeWidth="2.2">
            <rect pathLength="1" x="262" y="202" width="476" height="236" />
            {["M500 202v236", "M262 254h70v132h-70", "M738 254h-70v132h70", "M262 292h26v56h-26", "M738 292h-26v56h26"].map((d) => <path key={d} pathLength="1" d={d} />)}
            <circle pathLength="1" cx="500" cy="320" r="38" />
          </g>
          <circle cx="500" cy="320" r="3" fill="#FFFFFF" className="sm-spot" />
          <text {...T} x="500" y="424" fontSize={fs(11, 18)} fontWeight="700" fill="#FFFFFF" opacity="0.85" letterSpacing="3">PITCH</text>
          <g className="sm-ball" pointerEvents="none"><circle cx="500" cy="320" r="5.5" fill="#FFFFFF" stroke="#171717" strokeWidth="1.4" /></g>
        </g>

        {/* floodlights at the four open corners */}
        {[[150, 172], [850, 172], [150, 468], [850, 468]].map(([x, y], i) => <g key={`${x}-${y}`} pointerEvents="none"><circle cx={x} cy={y} r="13" fill="#FFF0A8" className="sm-lamp" style={{ animationDelay: `${i * 0.45}s` }} /><circle cx={x} cy={y} r="6" fill="#7E8A93" /><circle cx={x} cy={y} r="2.6" fill="#FFFFFF" /></g>)}

        {BLOCKS.map((b) => {
          const c = by[b.cat], off = !c || c.soldOut, n = mineInBlock(b, c, picked[b.cat]), free = freeInBlock(b, c), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
          const go = () => onBlock?.(b.key), two = !narrow && b.h * px >= 44;
          return (
            <g key={b.key} className={`sm-zone ${off ? "is-off" : ""} ${!interactive ? "is-static" : ""}`} style={{ opacity: dim(b.cat), animationDelay: `${Math.round(120 + (b.x - 120) * 0.55 + (b.y - 48) * 0.35)}ms` }}
              {...(interactive && !off ? { role: "button", tabIndex: 0, "aria-label": `${c.name} block ${b.n}, ${b.stand}, ${free} seats free. Choose seats.`, onClick: go, onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } } } : {})}>
              <g>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="10" fill={off ? "#9AA3AB" : FILL[b.cat]} />
                {n > 0 && <rect x={b.x - 4} y={b.y - 4} width={b.w + 8} height={b.h + 8} rx="13" fill="none" stroke="#FFD900" strokeWidth="6" className="sm-ring" />}
                <text {...T} x={cx} y={cy + (two ? -fs(7, 12) : 0)} dominantBaseline="central" fontSize={fs(17, 32)} fontWeight="800" fill="#FFFFFF">{b.code}</text>
                {two && <text {...T} x={cx} y={cy + fs(11, 18)} dominantBaseline="central" fontSize={fs(11, 15)} fontWeight="600" fill="#FFFFFF" opacity="0.92">{off ? "Sold out" : interactive ? `${free} free` : "250 seats"}</text>}
                {n > 0 && <g className="sm-badge" transform={`translate(${b.x + b.w - 6} ${b.y + 6})`} pointerEvents="none"><g><circle r={fs(12, 30)} fill="#FFD900" stroke="#071B32" strokeWidth={fs(2, 5)} /><text {...T} dominantBaseline="central" fontSize={fs(12, 28)} fontWeight="800" fill="#171717">{n}</text></g></g>}
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
