import { route, body, ok, str, ApiError } from "@/lib/api";
import { run } from "@/lib/db";
import { useCode, hashPassword, validatePassword } from "@/lib/auth";

export const POST = route(async (req) => {
  const b = await body(req);
  validatePassword(b.password);
  if (b.password !== b.confirm) throw new ApiError("The two passwords do not match.", 400, "invalid");
  const userId = await useCode("reset", str(b.token, 100));
  await run("UPDATE users SET password_hash = ? WHERE id = ?", await hashPassword(b.password), userId);
  return ok({ ok: true });
}, { limit: { key: "reset", max: 8 } });
