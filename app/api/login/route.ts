import { NextResponse } from "next/server";
import { createSession, SESSION_COOKIE, sessionCookieOptions, verifyLogin } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { errorResponse } from "@/lib/http";
import { credentialsSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`login:${ip}`, 10, 60_000)) return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  try {
    const parsed = credentialsSchema.safeParse(await req.json().catch(() => ({})));
    // Same message for every failure so accounts can't be enumerated.
    const bad = () => NextResponse.json({ error: "Incorrect email or password" }, { status: 401 });
    if (!parsed.success) return bad();
    const user = await verifyLogin(parsed.data.email, parsed.data.password);
    if (!user) return bad();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, await createSession(user.id), sessionCookieOptions);
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
