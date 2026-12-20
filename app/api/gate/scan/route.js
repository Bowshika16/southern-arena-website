import crypto from "node:crypto";
import { route, body, ok, ApiError } from "@/lib/api";
import { secrets } from "@/lib/secrets";
import { scanTicket } from "@/lib/bookings";

/** For the future gate-scanning app. Needs the gate key in the x-gate-key header. */
export const POST = route(async (req) => {
  const given = Buffer.from(req.headers.get("x-gate-key") || ""), want = Buffer.from((await secrets()).gate);
  if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) throw new ApiError("Not authorised.", 401, "unauthorised");
  const b = await body(req);
  return ok(await scanTicket(b.token, b.gate));
}, { external: true, limit: { key: "gate", max: 600 } });
