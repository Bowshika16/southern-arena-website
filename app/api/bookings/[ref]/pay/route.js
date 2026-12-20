import { route, body, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { initiatePayment } from "@/lib/bookings";

export const POST = route(async (req, ctx) => {
  const { ref } = await ctx.params;
  const b = await body(req);
  return ok(await initiatePayment(await requireUser(), ref, { method: b.method, payerHint: b.payerHint }));
}, { limit: { key: "pay", max: 12 } });
