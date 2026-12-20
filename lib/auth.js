import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { get, run, nowIso, inMinutes, audit } from "./db";
import { config } from "./config";
import { secrets } from "./secrets";
import { ApiError } from "./api";
import { sendMail } from "./mail";
import { loadSnapshot } from "./demo";

const COOKIE = "sa_session";
const key = async () => new TextEncoder().encode((await secrets()).auth);
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

export const hashPassword = (pw) => bcrypt.hash(pw, 11);
export const checkPassword = (pw, hash) => bcrypt.compare(pw, hash);

export function publicUser(u) {
  return u ? { id: u.id, name: u.name, email: u.email, phone: u.phone, verified: !!u.email_verified } : null;
}

export async function startSession(userId) {
  // The name, email and phone ride along so the demo without a shared database can recognise the person anywhere.
  const u = (await get("SELECT name, email, phone FROM users WHERE id = ?", userId)) || {};
  const token = await new SignJWT({ uid: userId, n: u.name, e: u.email, p: u.phone }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("14d").sign(await key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 14 * 86400 });
}

export async function endSession() { (await cookies()).delete(COOKIE); }

/** The signed-in user row, or null. */
export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await key());
    if (!config.statelessDemo) return (await get("SELECT * FROM users WHERE id = ?", Number(payload.uid))) || null;
    if (!payload.e) return null;
    // Demo without a shared database: this server may never have seen the person, so it adds them from the session.
    let user = await get("SELECT * FROM users WHERE email = ?", payload.e);
    if (!user) {
      await run("INSERT OR IGNORE INTO users (name, email, phone, password_hash, email_verified, created_at) VALUES (?,?,?,?,1,?)", payload.n || "Test Fan", payload.e, payload.p || "+232 76 000 000", "demo", nowIso());
      user = await get("SELECT * FROM users WHERE email = ?", payload.e);
    } else if (user.name !== payload.n || user.phone !== payload.p || !user.email_verified) {
      await run("UPDATE users SET name = ?, phone = ?, email_verified = 1 WHERE id = ?", payload.n || user.name, payload.p || user.phone, user.id);
      user = await get("SELECT * FROM users WHERE id = ?", user.id);
    }
    await loadSnapshot(user);
    return user;
  } catch (e) { if (config.statelessDemo) console.error("[demo]", e); return null; }
}

export async function requireUser() {
  const u = await currentUser();
  if (!u) throw new ApiError("Please sign in to continue.", 401, "unauthenticated");
  return u;
}

/**
 * TEST MODE only (config.testLogin): whatever is typed signs in. Unknown people get a ready-made verified
 * account; nothing is checked. Returns the user row.
 */
export async function testAccount({ identifier, name, phone, password }) {
  let id = String(identifier || "").trim().toLowerCase().slice(0, 200);
  if (!id) throw new ApiError("Enter an email address to continue.", 400, "invalid");
  if (!/^[^\s@]+@[^\s@]+$/.test(id)) id = `${id.replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "") || "fan"}@demo.test`;
  let user = await get("SELECT * FROM users WHERE email = ?", id);
  if (!user) {
    const local = id.split("@")[0].replace(/[._-]+/g, " ").replace(/\d+/g, "").trim() || "Test Fan";
    const fullName = String(name || "").trim().slice(0, 80) || local.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 80);
    const pw = String(password || "") || crypto.randomBytes(12).toString("hex");
    const uid = (await run("INSERT INTO users (name, email, phone, password_hash, email_verified, created_at) VALUES (?,?,?,?,1,?)", fullName, id, String(phone || "").trim().slice(0, 40) || "+232 76 000 000", await hashPassword(pw), nowIso())).lastInsertRowid;
    user = await get("SELECT * FROM users WHERE id = ?", uid);
    await audit(uid, "auth.test_account_created", "user", uid);
  } else if (!user.email_verified) {
    await run("UPDATE users SET email_verified = 1 WHERE id = ?", user.id);
    user = await get("SELECT * FROM users WHERE id = ?", user.id);
  }
  return user;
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
