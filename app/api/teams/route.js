import { ok } from "@/lib/api";
import { listTeams } from "@/lib/data";
export async function GET() { return ok({ teams: await listTeams() }); }
