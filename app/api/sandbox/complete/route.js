import crypto from "node:crypto";
import { route, body, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { paymentForProvider, signProviderEvent, handleProviderEvent } from "@/lib/bookings";
import { get } from "@/lib/db";
import { saveSnapshot } from "@/lib/demo";

/**
 * Stands in for the payment provider's own server while no merchant account is connected.
 * It builds the same signed notification a real provider would send and passes it through the
 * same verification as /api/payments/webhook. Remove this route when a live gateway is wired in.
 */
export const POST = route(async (req) => {
  const user = await requireUser();
  const b = await body(req);
  const p = await paymentForProvider(b.providerRef);
  if (!p || !await get("SELECT 1 x FROM bookings WHERE id = ? AND user_id = ?", p.booking_id, user.id)) throw new ApiError("Payment not found.", 404, "not_found");
  if (!["succeeded", "failed", "pending"].includes(b.outcome)) throw new ApiError("Unknown outcome.", 400, "invalid");
  const event = JSON.stringify({ id: `evt_${crypto.randomBytes(10).toString("hex")}`, provider_ref: p.provider_ref, status: b.outcome, amount: p.amount });
  await handleProviderEvent(event, await signProviderEvent(event));
  await saveSnapshot(user, p.reference);
  return ok({ reference: p.reference });
}, { limit: { key: "sandbox", max: 20 } });
