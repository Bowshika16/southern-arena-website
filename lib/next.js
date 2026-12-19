/** Only allow redirects back into this site. */
export const safeNext = (v, fallback = "/account") => (typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.includes("\\") ? v : fallback);
