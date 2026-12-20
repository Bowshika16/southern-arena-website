import { ok } from "@/lib/api";
import { getMatch } from "@/lib/data";
import { config } from "@/lib/config";

/** Match details with live ticket categories, prices, availability and the next free seats. */
export async function GET(_req, ctx) {
  const { slug } = await ctx.params;
  const match = await getMatch(slug, { withSeats: true });
  if (!match) return ok({ error: "Match not found.", code: "not_found" }, 404);
  return ok({ match, bookingFee: config.bookingFee, taxRatePercent: config.taxRatePercent, maxPerCategory: config.maxPerCategory, holdMinutes: config.holdMinutes });
}
