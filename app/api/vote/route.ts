import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { castVote, getPublicPollBySlug, getResults } from "@/lib/polls";
import { hashVoterToken, newVoterToken, VOTER_COOKIE } from "@/lib/voter";
import { rateLimit } from "@/lib/ratelimit";
import { errorResponse } from "@/lib/http";

const MESSAGES = {
  already_voted: "You've already voted on this poll.",
  closed: "This poll is closed.",
  not_found: "Poll not found.",
  invalid_option: "That option isn't part of this poll.",
} as const;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`vote:${ip}`, 20, 60_000)) return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  try {
    const { slug, optionId } = await req.json().catch(() => ({}));
    if (typeof slug !== "string" || typeof optionId !== "string") return NextResponse.json({ error: "slug and optionId are required" }, { status: 400 });

    const jar = await cookies();
    const existing = jar.get(VOTER_COOKIE)?.value;
    const token = existing && /^[a-f0-9]{64}$/.test(existing) ? existing : newVoterToken();
    const outcome = await castVote(slug, optionId, hashVoterToken(token, slug));
    if (outcome !== "ok") {
      const status = outcome === "not_found" ? 404 : outcome === "invalid_option" ? 400 : 409;
      return NextResponse.json({ error: MESSAGES[outcome], outcome }, { status });
    }
    const poll = await getPublicPollBySlug(slug);
    const results = await getResults(poll!.id);
    const res = NextResponse.json({ outcome, results });
    res.cookies.set(VOTER_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
