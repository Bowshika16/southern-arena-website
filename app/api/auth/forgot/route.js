import { route, body, ok, str } from "@/lib/api";
import { get } from "@/lib/db";
import { issueCode } from "@/lib/auth";

export const POST = route(async (req) => {
  const b = await body(req);
  const id = str(b.identifier, 200).toLowerCase();
  const user = await get("SELECT * FROM users WHERE email = ? OR REPLACE(phone, ' ', '') = REPLACE(?, ' ', '')", id, id);
  const demoToken = user ? await issueCode(user, "reset") : null;
  // Always the same answer, whether or not the account exists.
  return ok({ ok: true, demoLink: demoToken ? `/reset-password?token=${demoToken}` : null });
}, { limit: { key: "forgot", max: 5 } });
