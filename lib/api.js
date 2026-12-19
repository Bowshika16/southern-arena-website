import { NextResponse } from "next/server";
import { allow } from "./ratelimit";

export class ApiError extends Error {
  constructor(message, status = 400, code = "bad_request", extra = {}) { super(message); this.status = status; this.code = code; this.extra = extra; }
}

export const ok = (data = {}, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

export const clientIp = (req) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";

/** Wraps a route handler: same-origin check for writes, rate limit, JSON errors. */
export function route(handler, { limit, write = true, external = false } = {}) {
  return async (req, ctx) => {
    try {
      if (write && !external) {
        const origin = req.headers.get("origin");
        if (origin && new URL(origin).host !== req.headers.get("host")) throw new ApiError("Request blocked.", 403, "forbidden");
      }
      if (limit && !allow(`${limit.key}:${clientIp(req)}`, limit.max, limit.windowMs || 60000)) {
        throw new ApiError("Too many attempts. Please wait a minute and try again.", 429, "rate_limited");
      }
      return await handler(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) return ok({ error: e.message, code: e.code, ...e.extra }, e.status);
      console.error("[api]", e);
      return ok({ error: "Something went wrong on our side. Please try again.", code: "server_error" }, 500);
    }
  };
}

export async function body(req) {
  try { const b = await req.json(); if (b && typeof b === "object") return b; } catch {}
  throw new ApiError("The request could not be read.", 400, "invalid_json");
}

export const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export const isPhone = (v) => /^\+?[0-9 ()-]{7,20}$/.test(v);
