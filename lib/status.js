import { STATUS_LABEL } from "./format";

/** Chip colour and wording for a booking in lists and detail pages. */
export const statusChip = (b) => {
  const past = new Date(b.match.kickoffAt) < new Date();
  if (b.status === "confirmed") return past ? ["chip-grey", b.tickets.some((t) => t.status === "used") ? "Attended" : "Match played"] : ["chip-green", "Confirmed"];
  if (b.view === "payment_pending") return ["chip-amber", "Payment pending"];
  if (b.status === "pending_payment") return ["chip-amber", "Awaiting payment"];
  if (b.status === "refund_due") return ["chip-amber", "Refund due"];
  return ["chip-grey", STATUS_LABEL[b.status] || "Closed"];
};

