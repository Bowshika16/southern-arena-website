import Icon from "./Icon";

const NAMES = ["Select Seats", "Ticket Details", "Booking Summary", "Sign In", "Payment"];

/** Progress bar for the booking journey. On phones only the current step shows its name. */
export default function Steps({ current }) {
  return (
    <div className="bg-panel">
      <ol aria-label="Booking steps" className="wrap flex items-center justify-between gap-2 py-4 text-[14px] sm:gap-3">
        {NAMES.map((name, i) => {
          const n = i + 1, done = n < current, on = n === current;
          return (
            <li key={name} className="contents">
              <span aria-current={on ? "step" : undefined} className={`flex items-center gap-2.5 ${on ? "font-bold text-pitch" : done ? "font-semibold text-pitch" : "text-muted"}`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${on ? "bg-pitch text-white" : done ? "bg-mint" : "bg-line"}`}>{done ? <Icon name="check" size={18} stroke={3} /> : n}</span>
                <span className={on ? "" : "hidden md:inline"}>{name}</span>
              </span>
              {n < NAMES.length && <span aria-hidden="true" className={`h-0.5 min-w-3 flex-1 ${done ? "bg-pitch" : "bg-[#C9D4CD]"}`} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
