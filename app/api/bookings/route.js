import { route, body, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { createBooking, listBookings } from "@/lib/bookings";
import { get } from "@/lib/db";

export const GET = route(async () => ok({ bookings: await listBookings(await requireUser()) }), { write: false });

export const POST = route(async (req) => {
  const user = await requireUser();
  const b = await body(req);
  const match = await get("SELECT id FROM matches WHERE slug = ? AND published = 1", String(b.slug || ""));
  const reference = await createBooking(user, { matchId: match?.id, quantities: b.quantities, seats: b.seats && typeof b.seats === "object" ? b.seats : {}, names: Array.isArray(b.names) ? b.names : [], contactEmail: b.contactEmail, contactPhone: b.contactPhone });
  return ok({ reference }, 201);
}, { limit: { key: "booking", max: 12 } });
