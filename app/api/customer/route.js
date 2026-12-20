import { route, body, ok, str, isEmail, isPhone, ApiError } from "@/lib/api";
import { get, run, audit } from "@/lib/db";
import { requireUser, publicUser, checkPassword, hashPassword, validatePassword, startSession } from "@/lib/auth";

export const GET = route(async () => ok({ user: publicUser(await requireUser()) }), { write: false });

export const PATCH = route(async (req) => {
  const user = await requireUser();
  const b = await body(req);
  if (b.newPassword !== undefined) {
    if (!(await checkPassword(String(b.currentPassword || ""), user.password_hash))) throw new ApiError("Your current password is not correct.", 400, "bad_password");
    validatePassword(b.newPassword);
    await run("UPDATE users SET password_hash = ? WHERE id = ?", await hashPassword(b.newPassword), user.id);
    await audit(user.id, "customer.password_changed", "user", user.id);
    return ok({ ok: true });
  }
  const name = str(b.name, 80), email = str(b.email, 200).toLowerCase(), phone = str(b.phone, 40);
  if (name.length < 2) throw new ApiError("Enter your full name.", 400, "invalid");
  if (!isEmail(email)) throw new ApiError("Enter a valid email address.", 400, "invalid");
  if (!isPhone(phone)) throw new ApiError("Enter a valid mobile number.", 400, "invalid");
  if (email !== user.email && await get("SELECT 1 x FROM users WHERE email = ? AND id <> ?", email, user.id)) throw new ApiError("Another account already uses that email.", 409, "exists");
  // A changed email must be verified again before the next booking.
  await run("UPDATE users SET name = ?, email = ?, phone = ?, email_verified = ? WHERE id = ?", name, email, phone, email === user.email ? user.email_verified : 0, user.id);
  await audit(user.id, "customer.updated", "user", user.id);
  await startSession(user.id); // the session carries the name and contact details
  return ok({ ok: true, user: publicUser(await get("SELECT * FROM users WHERE id = ?", user.id)) });
}, { limit: { key: "customer", max: 20 } });
