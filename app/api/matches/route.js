import { ok } from "@/lib/api";
import { listUpcomingMatches } from "@/lib/data";

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  return ok(await listUpcomingMatches({ competition: sp.get("competition") || undefined, page: Number(sp.get("page") || 1) }));
}
