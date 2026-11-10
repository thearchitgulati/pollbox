import { NextResponse } from "next/server";
import { checkOwnerSecret, OWNER_COOKIE } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`login:${ip}`, 5, 60_000)) return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  const value = checkOwnerSecret(String(body.secret ?? ""));
  if (!value) return NextResponse.json({ error: "Incorrect access key" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(OWNER_COOKIE, value, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return res;
}
