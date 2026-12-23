import { cookies } from "next/headers";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { getPublicPollBySlug, getVotedOptions, getVoteTotal } from "@/lib/polls";
import { hashVoterToken, VOTER_COOKIE } from "@/lib/voter";
import { VoteForm } from "@/components/VoteForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const poll = await getPublicPollBySlug((await params).slug).catch(() => null);
  return { title: poll ? `${poll.title} — PollBox` : "Poll not found — PollBox" };
}

export default async function PublicPoll({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const poll = await getPublicPollBySlug(slug);
  if (!poll) notFound();

  const token = (await cookies()).get(VOTER_COOKIE)?.value;
  const votedOptionIds = token ? await getVotedOptions(poll.id, hashVoterToken(token, slug)) : null;
  const totalVotes = await getVoteTotal(poll.id);

  return (
    <>
      {poll.status === "closed" && <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700"><Lock size={12} />This poll is closed</p>}
      <h1 className="text-2xl font-semibold tracking-tight">{poll.title}</h1>
      {poll.description && <p className="mt-2 text-muted">{poll.description}</p>}
      <div className="mt-7">
        <VoteForm slug={slug} options={poll.options} votedOptionIds={votedOptionIds ?? []} maxChoices={poll.max_choices} closed={poll.status === "closed"} totalVotes={totalVotes} />
      </div>
    </>
  );
}
