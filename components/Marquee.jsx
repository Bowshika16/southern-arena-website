/** A row that scrolls sideways forever. Pauses on hover or focus; stands still for reduced-motion users. */
export default function Marquee({ children, seconds = 40, className = "", label }) {
  return (
    <div className={`marquee ${className}`} role="group" aria-label={label}>
      <div className="marquee-track" style={{ "--marquee-time": `${seconds}s` }}>
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden="true">{children}</div>
      </div>
    </div>
  );
}
