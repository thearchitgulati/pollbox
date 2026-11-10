import { NextResponse } from "next/server";
import { createSession, createUser, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { errorResponse } from "@/lib/http";
import { PollError } from "@/lib/supabase";
import { firstIssue, signupSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`signup:${ip}`, 5, 60_000)) return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  try {
    const parsed = signupSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) throw new PollError("invalid", firstIssue(parsed.error));
    const user = await createUser(parsed.data.email, parsed.data.password);
    const res = NextResponse.json({ ok: true }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, await createSession(user.id), sessionCookieOptions);
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
