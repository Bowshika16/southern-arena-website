import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { get, run, nowIso, inMinutes, audit } from "./db";
import { config } from "./config";
import { secrets } from "./secrets";
import { ApiError } from "./api";
import { sendMail } from "./mail";

const COOKIE = "sa_session";
const key = async () => new TextEncoder().encode((await secrets()).auth);
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

export const hashPassword = (pw) => bcrypt.hash(pw, 11);
export const checkPassword = (pw, hash) => bcrypt.compare(pw, hash);

export function publicUser(u) {
  return u ? { id: u.id, name: u.name, email: u.email, phone: u.phone, verified: !!u.email_verified } : null;
}

export async function startSession(userId) {
  const token = await new SignJWT({ uid: userId }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("14d").sign(await key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 14 * 86400 });
}

export async function endSession() { (await cookies()).delete(COOKIE); }

/** The signed-in user row, or null. */
export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await key());
    return (await get("SELECT * FROM users WHERE id = ?", Number(payload.uid))) || null;
  } catch { return null; }
}

export async function requireUser() {
  const u = await currentUser();
  if (!u) throw new ApiError("Please sign in to continue.", 401, "unauthenticated");
  return u;
}

/** Creates a one-time code or token, emails it, and returns it only in demo mode (no email service). */
export async function issueCode(user, purpose) {
  await run("UPDATE auth_codes SET used_at = ? WHERE user_id = ? AND purpose = ? AND used_at IS NULL", nowIso(), user.id, purpose);
  const secret = purpose === "verify" ? String(crypto.randomInt(100000, 1000000)) : crypto.randomBytes(24).toString("base64url");
  await run("INSERT INTO auth_codes (user_id, purpose, code_hash, expires_at, created_at) VALUES (?,?,?,?,?)", user.id, purpose, sha(secret), inMinutes(purpose === "verify" ? 10 : 30), nowIso());
  if (purpose === "verify") {
    await sendMail({ to: user.email, subject: "Your Southern Arena verification code", text: `Hello ${user.name},\n\nYour verification code is ${secret}. It expires in 10 minutes.\n\nSouthern Arena Stadium, Bo` });
  } else {
    await sendMail({ to: user.email, subject: "Reset your Southern Arena password", text: `Hello ${user.name},\n\nUse this link to set a new password. It expires in 30 minutes.\n${config.baseUrl}/reset-password?token=${secret}\n\nIf you did not ask for this, ignore this email.` });
  }
  return config.smtpConfigured ? null : secret;
}

/** Checks a code or token. Returns the user id, or throws. */
export async function useCode(purpose, secret, userId) {
  const row = userId
    ? await get("SELECT * FROM auth_codes WHERE user_id = ? AND purpose = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1", userId, purpose)
    : await get("SELECT * FROM auth_codes WHERE code_hash = ? AND purpose = ? AND used_at IS NULL", sha(secret), purpose);
  if (!row || row.expires_at < nowIso()) throw new ApiError(purpose === "verify" ? "That code has expired. Request a new one." : "This reset link has expired. Request a new one.", 400, "code_expired");
  if (row.attempts >= 5) throw new ApiError("Too many wrong attempts. Request a new code.", 400, "code_locked");
  if (row.code_hash !== sha(secret)) {
    await run("UPDATE auth_codes SET attempts = attempts + 1 WHERE id = ?", row.id);
    throw new ApiError("That code is not correct. Check it and try again.", 400, "code_wrong");
  }
  await run("UPDATE auth_codes SET used_at = ? WHERE id = ?", nowIso(), row.id);
  await audit(row.user_id, `auth.${purpose}`, "user", row.user_id);
  return row.user_id;
}

export function validatePassword(pw) {
  if (typeof pw !== "string" || pw.length < 8) throw new ApiError("Use at least 8 characters for your password.", 400, "weak_password");
  if (pw.length > 200) throw new ApiError("That password is too long.", 400, "weak_password");
}
