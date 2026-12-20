import { run, nowIso } from "./db";
import { config } from "./config";

/**
 * Sends an email. Every message is saved to the outbox table. When SMTP is configured it is
 * also sent for real; otherwise the site is in demo mode and the outbox is the only copy.
 * SMS can be added here in the same way once an SMS provider is chosen.
 */
export async function sendMail({ to, subject, text }) {
  const res = await run("INSERT INTO outbox (recipient, subject, body, created_at) VALUES (?,?,?,?)", to, subject, text, nowIso());
  if (!config.smtpConfigured) { console.log(`[mail:demo] to=${to} subject="${subject}"`); return; }
  try {
    const nodemailer = (await import("nodemailer")).default;
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await transport.sendMail({ from: process.env.MAIL_FROM || "Southern Arena Stadium <tickets@example.com>", to, subject, text });
    await run("UPDATE outbox SET delivered = 1 WHERE id = ?", Number(res.lastInsertRowid));
  } catch (e) { console.error("[mail] delivery failed:", e.message); }
}
