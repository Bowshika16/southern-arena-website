import { route, body, ok, str } from "@/lib/api";
import { run } from "@/lib/db";
import { requireUser, useCode } from "@/lib/auth";

export const POST = route(async (req) => {
  const user = await requireUser();
  const b = await body(req);
  await useCode("verify", str(b.code, 12).replace(/\s/g, ""), user.id);
  await run("UPDATE users SET email_verified = 1 WHERE id = ?", user.id);
  return ok({ ok: true });
}, { limit: { key: "verify", max: 12 } });
