import { randomBytes } from "node:crypto";
import { db, PollError } from "./supabase";
import type { DeviceInfo } from "./useragent";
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
  owner_id: string | null;
  max_choices: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  options: PollOption[];
};
export type PollResults = {
  poll_id: string;
  title: string;
  status: PollStatus;
  max_choices: number;
  total_votes: number;
  options: { option_id: string; option_text: string; votes: number; percentage: number }[];
};
export type VoteOutcome = "ok" | "already_voted" | "closed" | "not_found" | "invalid_option" | "invalid_selection";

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

/** With `ownerId`, only returns the poll if that user owns it (others get not_found, never a hint it exists). */
export async function getPoll(id: string, ownerId?: string): Promise<Poll> {
  let q = db().from("polls").select(POLL_SELECT).eq("id", parseId(id));
  if (ownerId) q = q.eq("owner_id", ownerId);
  const { data, error } = await q.maybeSingle();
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

export async function createPoll(input: unknown, ownerId: string | null): Promise<Poll> {
  const parsed = createPollSchema.safeParse(input);
  if (!parsed.success) throw new PollError("invalid", firstIssue(parsed.error));
  const { title, description, options, max_choices } = parsed.data;
  const { data, error } = await db().from("polls").insert({ title, description: description || null, slug: slugify(title), owner_id: ownerId, max_choices: max_choices ?? 1 }).select("id").single();
  if (error) throw dbError(error);
  const { error: optErr } = await db().from("poll_options").insert(options.map((option_text, position) => ({ poll_id: data.id, option_text, position })));
  if (optErr) {
    await db().from("polls").delete().eq("id", data.id); // don't leave an option-less poll behind
    throw dbError(optErr);
  }
  return getPoll(data.id);
}

export async function updatePoll(id: string, input: unknown, ownerId: string): Promise<Poll> {
  const pollId = parseId(id);
  const parsed = updatePollSchema.safeParse(input);
  if (!parsed.success) throw new PollError("invalid", firstIssue(parsed.error));
  const { title, description, options, max_choices } = parsed.data;
  const current = await getPoll(pollId, ownerId);
  if (current.status === "closed") throw new PollError("conflict", "Closed polls cannot be edited");
  if (max_choices !== undefined && max_choices !== current.max_choices && (await getVoteTotal(pollId)) > 0) {
    throw new PollError("conflict", "max_choices cannot be changed after votes exist");
  }
  const nextMax = max_choices ?? current.max_choices;
  const nextCount = options ? options.length : current.options.length;
  if (nextMax > nextCount) throw new PollError("invalid", "max_choices cannot exceed the number of options");
  if (options) {
    const { error } = await db().rpc("replace_poll_options", { p_poll_id: pollId, p_options: options });
    if (error) throw dbError(error);
  }
  const patch: Record<string, unknown> = {};
  if (title !== undefined) patch.title = title;
  if (max_choices !== undefined) patch.max_choices = max_choices;
  if (description !== undefined) patch.description = description || null;
  if (Object.keys(patch).length) {
    const { error } = await db().from("polls").update(patch).eq("id", pollId);
    if (error) throw dbError(error);
  }
  return getPoll(pollId, ownerId);
}

export async function publishPoll(id: string, ownerId: string | null): Promise<Poll> {
  const poll = await getPoll(id, ownerId ?? undefined);
  if (poll.status === "closed") throw new PollError("conflict", "Closed polls cannot be published again");
  if (poll.status === "published") return poll;
  const { error } = await db().from("polls").update({ status: "published", published_at: new Date().toISOString() }).eq("id", poll.id);
  if (error) throw dbError(error);
  return getPoll(poll.id);
}

export async function closePoll(id: string, ownerId: string): Promise<Poll> {
  const poll = await getPoll(id, ownerId);
  if (poll.status === "draft") throw new PollError("conflict", "Draft polls haven't been published; publish before closing");
  if (poll.status === "closed") return poll;
  const { error } = await db().from("polls").update({ status: "closed" }).eq("id", poll.id);
  if (error) throw dbError(error);
  return getPoll(poll.id);
}

export async function getResults(id: string, ownerId: string): Promise<PollResults> {
  const poll = await getPoll(id, ownerId);
  const [counts, total] = await Promise.all([
    db().rpc("option_vote_counts", { p_poll_id: poll.id }),
    getVoteTotal(poll.id),
  ]);
  if (counts.error) throw dbError(counts.error);
  const byOption = new Map<string, number>((counts.data ?? []).map((r: any) => [r.option_id, Number(r.vote_count)]));
  return {
    poll_id: poll.id,
    title: poll.title,
    status: poll.status,
    max_choices: poll.max_choices,
    total_votes: total, // number of voters; with multiple choice, option counts/percentages are per voter and can sum above 100%
    options: poll.options.map((o) => {
      const votes = byOption.get(o.id) ?? 0;
      return { option_id: o.id, option_text: o.option_text, votes, percentage: total ? Math.round((votes / total) * 1000) / 10 : 0 };
    }),
  };
}

export async function listPolls(ownerId: string): Promise<(Poll & { total_votes: number })[]> {
  const [polls, totals] = await Promise.all([
    db().from("polls").select(POLL_SELECT).eq("owner_id", ownerId).order("created_at", { ascending: false }),
    db().rpc("poll_vote_totals"),
  ]);
  if (polls.error) throw dbError(polls.error);
  if (totals.error) throw dbError(totals.error);
  const t = new Map<string, number>((totals.data ?? []).map((r: any) => [r.poll_id, Number(r.vote_count)]));
  return (polls.data ?? []).map((p: any) => ({ ...normalize(p), total_votes: t.get(p.id) ?? 0 }));
}

export type VoterInfo = { name: string; ip: string | null; userAgent: string | null; device: DeviceInfo };

export async function castVote(slug: string, optionIds: string[], tokenHash: string, voter: VoterInfo): Promise<VoteOutcome> {
  const { data, error } = await db().rpc("cast_vote", {
    p_slug: slug,
    p_option_ids: optionIds,
    p_token_hash: tokenHash,
    p_voter_name: voter.name,
    p_ip: voter.ip,
    p_user_agent: voter.userAgent,
    p_browser: voter.device.browser,
    p_os: voter.device.os,
    p_device_type: voter.device.device_type,
  });
  if (error) {
    if (error.code === "22P02") return "invalid_option"; // malformed uuid
    throw dbError(error);
  }
  return data as VoteOutcome;
}

/** The options this browser picked on the poll, or null if it hasn't voted. */
export async function getVotedOptions(pollId: string, tokenHash: string): Promise<string[] | null> {
  const { data, error } = await db().from("ballots").select("choices:vote_choices(option_id)").eq("poll_id", pollId).eq("voter_token_hash", tokenHash).maybeSingle();
  if (error) throw dbError(error);
  return data ? (data.choices as { option_id: string }[]).map((c) => c.option_id) : null;
}

/** Number of voters (ballots) on the poll. */
export async function getVoteTotal(pollId: string): Promise<number> {
  const { count, error } = await db().from("ballots").select("id", { count: "exact", head: true }).eq("poll_id", pollId);
  if (error) throw dbError(error);
  return count ?? 0;
}

export type VoteRecord = { id: string; voter_name: string | null; option_ids: string[]; option_texts: string[]; ip_address: string | null; browser: string | null; os: string | null; device_type: string | null; created_at: string };

/** Per-voter audit rows for the poll owner's dashboard (newest first, capped at 500). */
export async function listVotes(pollId: string, ownerId: string): Promise<VoteRecord[]> {
  const poll = await getPoll(pollId, ownerId); // ownership check
  const order = new Map(poll.options.map((o) => [o.id, o.position]));
  const { data, error } = await db().from("ballots").select("id, voter_name, ip_address, browser, os, device_type, created_at, choices:vote_choices(option:poll_options(id, option_text))").eq("poll_id", pollId).order("created_at", { ascending: false }).limit(500);
  if (error) throw dbError(error);
  return (data ?? []).map((v: any) => ({
    id: v.id,
    voter_name: v.voter_name,
    ...(() => {
      const opts = [...(v.choices ?? [])].map((c: any) => c.option).filter(Boolean).sort((a: any, b: any) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
      return { option_ids: opts.map((o: any) => o.id as string), option_texts: opts.map((o: any) => o.option_text as string) };
    })(),
    ip_address: v.ip_address,
    browser: v.browser,
    os: v.os,
    device_type: v.device_type,
    created_at: v.created_at,
  }));
}

/** Permanently removes a poll with its options, responses and usage events. */
export async function deletePoll(id: string, ownerId: string): Promise<void> {
  const poll = await getPoll(id, ownerId); // ownership check
  const { error } = await db().from("polls").delete().eq("id", poll.id);
  if (error) throw dbError(error);
}

export async function deleteResponse(pollId: string, responseId: string, ownerId: string): Promise<void> {
  const poll = await getPoll(pollId, ownerId); // ownership check
  const { data, error } = await db().from("ballots").delete().eq("id", parseId(responseId)).eq("poll_id", poll.id).select("id");
  if (error) throw dbError(error);
  if (!data.length) throw new PollError("not_found", "Response not found");
}

/** A respondent removing their own response, identified by their browser's voter token. */
export async function deleteOwnResponse(slug: string, tokenHash: string): Promise<boolean> {
  const poll = await getPublicPollBySlug(slug);
  if (!poll) return false;
  const { data, error } = await db().from("ballots").delete().eq("poll_id", poll.id).eq("voter_token_hash", tokenHash).select("id");
  if (error) throw dbError(error);
  return data.length > 0;
}
