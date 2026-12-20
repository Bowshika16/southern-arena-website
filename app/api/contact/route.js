import { route, body, ok, str, ApiError } from "@/lib/api";
import { run, nowIso } from "@/lib/db";

export const POST = route(async (req) => {
  const b = await body(req);
  const name = str(b.name, 80), contact = str(b.contact, 200), topic = str(b.topic, 60), message = str(b.message, 2000);
  if (name.length < 2) throw new ApiError("Enter your name.", 400, "invalid");
  if (contact.length < 5) throw new ApiError("Enter an email address or mobile number so we can reply.", 400, "invalid");
  if (message.length < 10) throw new ApiError("Tell us a little more so we can help.", 400, "invalid");
  await run("INSERT INTO contact_messages (name, contact, topic, booking_reference, message, created_at) VALUES (?,?,?,?,?,?)", name, contact, topic || "Something else", str(b.reference, 20) || null, message, nowIso());
  return ok({ ok: true }, 201);
}, { limit: { key: "contact", max: 5 } });
