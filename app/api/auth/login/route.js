import crypto from "node:crypto";
import { route, body, ok, str, isEmail, ApiError } from "@/lib/api";
import { get, run, nowIso, audit } from "@/lib/db";
import { checkPassword, hashPassword, startSession, publicUser } from "@/lib/auth";
import { config } from "@/lib/config";

export const POST = route(async (req) => {
  const b = await body(req);
  const id = str(b.identifier, 200).toLowerCase();
  let user = await get("SELECT * FROM users WHERE email = ? OR REPLACE(phone, ' ', '') = REPLACE(?, ' ', '')", id, id);
  if (config.testLogin) {
    // TEST MODE (TEST_LOGIN is not "off"): any email signs in, so the payment flow can be tried quickly.
    // Unknown emails get a ready-made verified account; no password or code is checked.
    if (!user) {
      if (!isEmail(id)) throw new ApiError("Enter an email address, for example fan@example.com.", 400, "invalid");
      const local = id.split("@")[0].replace(/[._-]+/g, " ").replace(/\d+/g, "").trim() || "Test Fan";
      const name = local.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 80);
      const pw = String(b.password || "") || crypto.randomBytes(12).toString("hex");
      const uid = Number((await run("INSERT INTO users (name, email, phone, password_hash, email_verified, created_at) VALUES (?,?,?,?,1,?)", name, id, "+232 76 000 000", await hashPassword(pw), nowIso())).lastInsertRowid);
      user = await get("SELECT * FROM users WHERE id = ?", uid);
      await audit(uid, "auth.test_account_created", "user", uid);
    } else if (!user.email_verified) {
      await run("UPDATE users SET email_verified = 1 WHERE id = ?", user.id);
      user = await get("SELECT * FROM users WHERE id = ?", user.id);
    }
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
