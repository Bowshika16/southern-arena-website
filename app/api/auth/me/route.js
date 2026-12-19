import { ok } from "@/lib/api";
import { currentUser, publicUser } from "@/lib/auth";

export async function GET() { return ok({ user: publicUser(await currentUser()) }); }
