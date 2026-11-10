import { cookies } from "next/headers";
import type { Metadata } from "next";
import { Lock, SearchX } from "lucide-react";
import { getPublicPollBySlug, getResults, hasVoted } from "@/lib/polls";
import { hashVoterToken, VOTER_COOKIE } from "@/lib/voter";
import { VoteForm } from "@/components/VoteForm";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const poll = await getPublicPollBySlug((await params).slug).catch(() => null);
  return { title: poll ? `${poll.title} — PollBox` : "Poll not found — PollBox" };
}

export default async function PublicPoll({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const poll = await getPublicPollBySlug(slug);
  let body: React.ReactNode;

  if (!poll) {
    body = (
      <div className="py-10 text-center">
        <SearchX className="mx-auto text-muted" size={32} />
        <h1 className="mt-3 text-xl font-semibold">Poll not found</h1>
        <p className="mt-1 text-sm text-muted">This link may be wrong, or the poll hasn't been published yet.</p>
      </div>
    );
  } else {
    const token = (await cookies()).get(VOTER_COOKIE)?.value;
    const voted = token ? await hasVoted(poll.id, hashVoterToken(token, slug)) : false;
    const showResults = voted || poll.status === "closed";
    const results = showResults ? await getResults(poll.id) : null;
    body = (
      <>
        {poll.status === "closed" && <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700"><Lock size={12} />This poll is closed</p>}
        <h1 className="text-2xl font-semibold tracking-tight">{poll.title}</h1>
        {poll.description && <p className="mt-2 text-muted">{poll.description}</p>}
        <div className="mt-7">
          <VoteForm slug={slug} options={poll.options} initialResults={results} />
        </div>
        {voted && poll.status !== "closed" && <p className="mt-4 text-sm text-muted">You've already voted from this browser.</p>}
      </>
    );
  }

  return (
    <main className="min-h-screen bg-surface px-4 py-8 sm:py-14">
      <div className="mx-auto max-w-xl">
        <div className="card p-6 sm:p-9">{body}</div>
        <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted">Made with <Logo /></p>
      </div>
    </main>
  );
}
