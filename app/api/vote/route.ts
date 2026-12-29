import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { isIP } from "node:net";
import { castVote, deleteOwnResponse, getPublicPollBySlug, getVoteTotal } from "@/lib/polls";
import { hashVoterToken, newVoterToken, VOTER_COOKIE } from "@/lib/voter";
import { rateLimit } from "@/lib/ratelimit";
import { errorResponse } from "@/lib/http";
import { parseUserAgent } from "@/lib/useragent";
import { voteOptionIdsSchema, voterNameSchema } from "@/lib/validation";

const MESSAGES = {
  already_voted: "You've already voted on this poll.",
  closed: "This poll is closed.",
  not_found: "Poll not found.",
  invalid_option: "That option isn't part of this poll.",
  invalid_selection: "You selected more options than this poll allows.",
} as const;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? req.headers.get("x-real-ip") ?? "unknown";
  if (!rateLimit(`vote:${ip}`, 20, 60_000)) return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  try {
    const { slug, optionIds, name } = await req.json().catch(() => ({}));
    if (typeof slug !== "string") return NextResponse.json({ error: "slug is required" }, { status: 400 });
    const idsResult = voteOptionIdsSchema.safeParse(optionIds);
    if (!idsResult.success) return NextResponse.json({ error: idsResult.error.issues[0].message }, { status: 400 });
    const nameResult = voterNameSchema.safeParse(name);
    if (!nameResult.success) return NextResponse.json({ error: nameResult.error.issues[0].message }, { status: 400 });

    const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 400);
    const jar = await cookies();
    const existing = jar.get(VOTER_COOKIE)?.value;
    const token = existing && /^[a-f0-9]{64}$/.test(existing) ? existing : newVoterToken();
    const outcome = await castVote(slug, idsResult.data, hashVoterToken(token, slug), {
      name: nameResult.data,
      ip: isIP(ip) ? ip : null,
      userAgent: userAgent || null,
      device: parseUserAgent(userAgent),
    });
    if (outcome !== "ok") {
      const status = outcome === "not_found" ? 404 : outcome === "invalid_option" || outcome === "invalid_selection" ? 400 : 409;
      return NextResponse.json({ error: MESSAGES[outcome], outcome }, { status });
    }
    const poll = await getPublicPollBySlug(slug);
    const res = NextResponse.json({ outcome, total_votes: await getVoteTotal(poll!.id) });
    res.cookies.set(VOTER_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}

/** Lets a respondent remove their own response, from the browser they voted in. */
export async function DELETE(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!rateLimit(`unvote:${ip}`, 20, 60_000)) return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  try {
    const { slug } = await req.json().catch(() => ({}));
    const token = (await cookies()).get(VOTER_COOKIE)?.value;
    if (typeof slug !== "string" || !token || !(await deleteOwnResponse(slug, hashVoterToken(token, slug)))) {
      return NextResponse.json({ error: "No response to remove" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
