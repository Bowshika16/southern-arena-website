import { route, body, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { initiatePayment } from "@/lib/bookings";
import { saveSnapshot } from "@/lib/demo";

export const POST = route(async (req, ctx) => {
  const { ref } = await ctx.params;
  const b = await body(req);
  const user = await requireUser();
  const started = await initiatePayment(user, ref, { method: b.method, payerHint: b.payerHint });
  await saveSnapshot(user, ref);
  return ok(started);
}, { limit: { key: "pay", max: 12 } });
