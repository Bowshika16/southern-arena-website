import { route, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { ticketsPdf } from "@/lib/tickets";

/** PDF of every ticket in a booking, or one ticket with ?ticket=NUMBER. Owner only. */
export const GET = route(async (req, ctx) => {
  const { ref } = await ctx.params;
  const booking = await getBooking(await requireUser(), ref);
  if (!booking || booking.status !== "confirmed") throw new ApiError("Tickets not found.", 404, "not_found");
  const one = new URL(req.url).searchParams.get("ticket");
  const tickets = one ? booking.tickets.filter((t) => t.number === one) : booking.tickets;
  if (!tickets.length) throw new ApiError("Ticket not found.", 404, "not_found");
  const bytes = await ticketsPdf(booking, tickets);
  return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="southern-arena-${one || ref}.pdf"`, "Cache-Control": "no-store" } });
}, { write: false });
