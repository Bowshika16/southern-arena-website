import { ok } from "@/lib/api";
import { listCompetitions } from "@/lib/data";
export async function GET() { return ok({ competitions: await listCompetitions() }); }
