import { route, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";

export const GET = route(async (_req, ctx) => {
  const { ref } = await ctx.params;
  const booking = await getBooking(await requireUser(), ref);
  if (!booking) throw new ApiError("Booking not found.", 404, "not_found");
  // QR tokens stay on the server; pages render the QR images themselves.
  return ok({ booking: { ...booking, tickets: booking.tickets.map(({ token, ...t }) => t) } });
}, { write: false });
