import { route, ok } from "@/lib/api";
import { requireUser, issueCode } from "@/lib/auth";

export const POST = route(async () => {
  const user = await requireUser();
  if (user.email_verified) return ok({ ok: true, verified: true });
  return ok({ ok: true, demoCode: await issueCode(user, "verify") });
}, { limit: { key: "resend", max: 5 } });
