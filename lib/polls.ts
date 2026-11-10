import { randomBytes } from "node:crypto";
import { db, PollError } from "./supabase";
import { createPollSchema, updatePollSchema, uuidSchema, firstIssue } from "./validation";

export type PollStatus = "draft" | "published" | "closed";
export type PollOption = { id: string; option_text: string; position: number };
export type Poll = {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  status: PollStatus;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  options: PollOption[];
};
export type PollResults = {
  poll_id: string;
  title: string;
  status: PollStatus;
  total_votes: number;
  options: { option_id: string; option_text: string; votes: number; percentage: number }[];
};
export type VoteOutcome = "ok" | "already_voted" | "closed" | "not_found" | "invalid_option";

export const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const publicUrl = (slug: string) => `${appUrl()}/p/${slug}`;

function dbError(e: { message: string; code?: string }): PollError {
  if (e.code === "23514") return new PollError("conflict", e.message);
  return new PollError("db", `Database error: ${e.message}`);
}

function slugify(title: string): string {
  const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  return `${base || "poll"}-${randomBytes(3).toString("hex")}`;
}

function parseId(id: string): string {
  const r = uuidSchema.safeParse(id);
  if (!r.success) throw new PollError("invalid", firstIssue(r.error));
  return r.data;
}

const POLL_SELECT = "*, options:poll_options(id, option_text, position)";

function normalize(row: any): Poll {
  return { ...row, options: [...(row.options ?? [])].sort((a: PollOption, b: PollOption) => a.position - b.position) };
}

export async function getPoll(id: string): Promise<Poll> {
  const { data, error } = await db().from("polls").select(POLL_SELECT).eq("id", parseId(id)).maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new PollError("not_found", `No poll found with id ${id}`);
  return normalize(data);
}

/** Public lookup: draft polls are treated as nonexistent. */
export async function getPublicPollBySlug(slug: string): Promise<Poll | null> {
  const { data, error } = await db().from("polls").select(POLL_SELECT).eq("slug", slug).neq("status", "draft").maybeSingle();
  if (error) throw dbError(error);
  return data ? normalize(data) : null;
}

export async function createPoll(input: unknown): Promise<Poll> {
  const parsed = createPollSchema.safeParse(input);
  if (!parsed.success) throw new PollError("invalid", firstIssue(parsed.error));
  const { title, description, options } = parsed.data;
  const { data, error } = await db().from("polls").insert({ title, description: description || null, slug: slugify(title) }).select("id").single();
  if (error) throw dbError(error);
  const { error: optErr } = await db().from("poll_options").insert(options.map((option_text, position) => ({ poll_id: data.id, option_text, position })));
  if (optErr) {
    await db().from("polls").delete().eq("id", data.id); // don't leave an option-less poll behind
    throw dbError(optErr);
  }
  return getPoll(data.id);
}

export async function updatePoll(id: string, input: unknown): Promise<Poll> {
  const pollId = parseId(id);
  const parsed = updatePollSchema.safeParse(input);
  if (!parsed.success) throw new PollError("invalid", firstIssue(parsed.error));
  const { title, description, options } = parsed.data;
  const current = await getPoll(pollId);
  if (current.status === "closed") throw new PollError("conflict", "Closed polls cannot be edited");
  if (options) {
    const { error } = await db().rpc("replace_poll_options", { p_poll_id: pollId, p_options: options });
    if (error) throw dbError(error);
  }
  const patch: Record<string, unknown> = {};
  if (title !== undefined) patch.title = title;
  if (description !== undefined) patch.description = description || null;
  if (Object.keys(patch).length) {
    const { error } = await db().from("polls").update(patch).eq("id", pollId);
    if (error) throw dbError(error);
  }
  return getPoll(pollId);
}

export async function publishPoll(id: string): Promise<Poll> {
  const poll = await getPoll(id);
  if (poll.status === "closed") throw new PollError("conflict", "Closed polls cannot be published again");
  if (poll.status === "published") return poll;
  const { error } = await db().from("polls").update({ status: "published", published_at: new Date().toISOString() }).eq("id", poll.id);
  if (error) throw dbError(error);
  return getPoll(poll.id);
}

export async function closePoll(id: string): Promise<Poll> {
  const poll = await getPoll(id);
  if (poll.status === "draft") throw new PollError("conflict", "Draft polls haven't been published; publish before closing");
  if (poll.status === "closed") return poll;
  const { error } = await db().from("polls").update({ status: "closed" }).eq("id", poll.id);
  if (error) throw dbError(error);
  return getPoll(poll.id);
}

export async function getResults(id: string): Promise<PollResults> {
  const poll = await getPoll(id);
  const { data, error } = await db().rpc("option_vote_counts", { p_poll_id: poll.id });
  if (error) throw dbError(error);
  const counts = new Map<string, number>((data ?? []).map((r: any) => [r.option_id, Number(r.vote_count)]));
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  return {
    poll_id: poll.id,
    title: poll.title,
    status: poll.status,
    total_votes: total,
    options: poll.options.map((o) => {
      const votes = counts.get(o.id) ?? 0;
      return { option_id: o.id, option_text: o.option_text, votes, percentage: total ? Math.round((votes / total) * 1000) / 10 : 0 };
    }),
  };
}

export async function listPolls(): Promise<(Poll & { total_votes: number })[]> {
  const [polls, totals] = await Promise.all([
    db().from("polls").select(POLL_SELECT).order("created_at", { ascending: false }),
    db().rpc("poll_vote_totals"),
  ]);
  if (polls.error) throw dbError(polls.error);
  if (totals.error) throw dbError(totals.error);
  const t = new Map<string, number>((totals.data ?? []).map((r: any) => [r.poll_id, Number(r.vote_count)]));
  return (polls.data ?? []).map((p: any) => ({ ...normalize(p), total_votes: t.get(p.id) ?? 0 }));
}

export async function castVote(slug: string, optionId: string, tokenHash: string): Promise<VoteOutcome> {
  const { data, error } = await db().rpc("cast_vote", { p_slug: slug, p_option_id: optionId, p_token_hash: tokenHash });
  if (error) {
    if (error.code === "22P02") return "invalid_option"; // malformed uuid
    throw dbError(error);
  }
  return data as VoteOutcome;
}

export async function hasVoted(pollId: string, tokenHash: string): Promise<boolean> {
  const { count, error } = await db().from("votes").select("id", { count: "exact", head: true }).eq("poll_id", pollId).eq("voter_token_hash", tokenHash);
  if (error) throw dbError(error);
  return (count ?? 0) > 0;
}
