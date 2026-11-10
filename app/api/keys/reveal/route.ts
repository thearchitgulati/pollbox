import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { revealKey } from "@/lib/apikeys";
import { errorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/** Returns the full key only on demand (eye / copy buttons), never in the page HTML. */
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!rateLimit(`reveal:${user.id}`, 30, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  try {
    const key = await revealKey(user.id);
    if (!key) return NextResponse.json({ error: "No active key" }, { status: 404 });
    return NextResponse.json({ key }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
