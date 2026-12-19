import { route, ok } from "@/lib/api";
import { handleProviderEvent } from "@/lib/bookings";

/** Server-to-server notification from the payment provider. The signature is checked before anything else. */
export const POST = route(async (req) => {
  const raw = await req.text();
  const result = await handleProviderEvent(raw, req.headers.get("x-signature"));
  return ok({ received: true, duplicate: !!result.duplicate });
}, { external: true, limit: { key: "webhook", max: 120 } });
