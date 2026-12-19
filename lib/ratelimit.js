// Small in-memory rate limiter. Good for one server; use a shared store (Redis) when scaling out.
const buckets = globalThis.__saBuckets || (globalThis.__saBuckets = new Map());

export function allow(key, max, windowMs) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, { n: 1, reset: now + windowMs }); return true; }
  b.n += 1;
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  return b.n <= max;
}
