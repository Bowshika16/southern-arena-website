import { route, body, ok, str, ApiError } from "@/lib/api";
import { get, audit } from "@/lib/db";
import { checkPassword, startSession, publicUser, testAccount } from "@/lib/auth";
import { config } from "@/lib/config";

export const POST = route(async (req) => {
  const b = await body(req);
  const id = str(b.identifier, 200).toLowerCase();
  let user = await get("SELECT * FROM users WHERE email = ? OR REPLACE(phone, ' ', '') = REPLACE(?, ' ', '')", id, id);
  if (config.testLogin) {
    // TEST MODE (TEST_LOGIN is not "off"): whatever is typed signs in, so the booking flow can be tried quickly.
    user = await testAccount({ identifier: b.identifier, password: b.password });
    await startSession(user.id);
    await audit(user.id, "auth.test_login", "user", user.id);
    return ok({ ok: true, user: publicUser(user), testMode: true });
  }
  // Same message either way, so the form does not reveal which accounts exist.
  if (!user || !(await checkPassword(String(b.password || ""), user.password_hash))) throw new ApiError("Those details do not match an account. Check them and try again.", 401, "bad_credentials");
  await startSession(user.id);
  await audit(user.id, "auth.login", "user", user.id);
  return ok({ ok: true, user: publicUser(user) });
}, { limit: { key: "login", max: 10 } });
