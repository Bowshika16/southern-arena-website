import { route, body, ok, str, isEmail, isPhone, ApiError } from "@/lib/api";
import { get, run, nowIso, audit } from "@/lib/db";
import { hashPassword, validatePassword, startSession, issueCode, testAccount } from "@/lib/auth";
import { config } from "@/lib/config";

export const POST = route(async (req) => {
  const b = await body(req);
  if (config.testLogin) {
    // TEST MODE: no checks and no verification code. The account is ready at once.
    const user = await testAccount({ identifier: b.email, name: b.name, phone: b.phone, password: b.password });
    await startSession(user.id);
    return ok({ ok: true, verified: true, testMode: true }, 201);
  }
  const name = str(b.name, 80), email = str(b.email, 200).toLowerCase(), phone = str(b.phone, 40);
  if (name.length < 2) throw new ApiError("Enter your full name.", 400, "invalid", { field: "name" });
  if (!isEmail(email)) throw new ApiError("Enter a valid email address.", 400, "invalid", { field: "email" });
  if (!isPhone(phone)) throw new ApiError("Enter a valid mobile number, for example +232 76 000 000.", 400, "invalid", { field: "phone" });
  validatePassword(b.password);
  if (b.password !== b.confirm) throw new ApiError("The two passwords do not match.", 400, "invalid", { field: "confirm" });
  if (await get("SELECT 1 x FROM users WHERE email = ?", email)) throw new ApiError("An account with this email already exists. Sign in instead.", 409, "exists", { field: "email" });
  const id = Number((await run("INSERT INTO users (name, email, phone, password_hash, created_at) VALUES (?,?,?,?,?)", name, email, phone, await hashPassword(b.password), nowIso())).lastInsertRowid);
  await audit(id, "auth.register", "user", id);
  await startSession(id);
  const demoCode = await issueCode({ id, name, email }, "verify");
  return ok({ ok: true, demoCode }, 201);
}, { limit: { key: "register", max: 8 } });
