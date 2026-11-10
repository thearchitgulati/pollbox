import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { generateKey } from "@/lib/apikeys";
import { errorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";

/** Generate (or regenerate) the signed-in user's AI key. Regenerating revokes the previous key and any OAuth connections. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!rateLimit(`keygen:${user.id}`, 10, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  try {
    const { scopes } = await req.json().catch(() => ({}));
    return NextResponse.json({ key: await generateKey(user.id, scopes) }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
