import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DATA_DIR } from "./config";
import { get, run, usingTurso } from "./db";

const ENV = { auth: "AUTH_SECRET", webhook: "PAYMENT_WEBHOOK_SECRET", gate: "GATE_API_KEY" };

/**
 * Secrets come from the environment. Any that are not set are generated once and kept:
 * in the database when Turso is used (so every server instance shares them), otherwise in data/.secrets.json.
 */
async function load() {
  const out = {};
  if (usingTurso) {
    for (const [key, env] of Object.entries(ENV)) {
      if (process.env[env]) { out[key] = process.env[env]; continue; }
      await run("INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)", `secret:${key}`, crypto.randomBytes(32).toString("hex"));
      out[key] = (await get("SELECT value FROM meta WHERE key = ?", `secret:${key}`)).value;
    }
    return out;
  }
  const file = path.join(DATA_DIR, ".secrets.json");
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  for (const [key, env] of Object.entries(ENV)) out[key] = process.env[env] || saved[key] || (saved[key] = crypto.randomBytes(32).toString("hex"));
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(file, JSON.stringify(saved, null, 2), { mode: 0o600 }); } catch {}
  return out;
}

export function secrets() {
  const g = globalThis;
  if (!g.__saSecrets) { g.__saSecrets = load(); g.__saSecrets.catch(() => { g.__saSecrets = null; }); }
  return g.__saSecrets;
}
