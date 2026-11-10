import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { getPoll, getResults, listVotes, publicUrl } from "@/lib/polls";
import { PollError } from "@/lib/supabase";
import { StatusBadge } from "@/components/StatusBadge";
import { ResultBars } from "@/components/ResultBars";
import { VotersTable } from "@/components/VotersTable";
import { CopyButton } from "@/components/CopyButton";
import { PollActionButton } from "@/components/PollActions";

export const dynamic = "force-dynamic";

const first = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function ResultsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = (await currentUser())!;
  let poll, results, votes;
  try {
    poll = await getPoll(id, user.id);
    results = await getResults(id, user.id);
    votes = await listVotes(id, user.id);
  } catch (e) {
    if (e instanceof PollError && (e.code === "not_found" || e.code === "invalid")) notFound();
    throw e;
  }
  const url = publicUrl(poll.slug);
  return (
    <>
      <Link href="/dashboard" className="mb-5 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft size={14} />All polls</Link>
      <div className="card space-y-6 p-7">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-xl font-semibold tracking-tight">{poll.title}</h1><StatusBadge status={poll.status} /></div>
          {poll.description && <p className="mt-1 text-sm text-muted">{poll.description}</p>}
        </div>
        <div className="rounded-xl bg-surface p-4">
          <p className="text-3xl font-semibold tabular-nums">{results.total_votes}</p>
          <p className="text-sm text-muted">total {results.total_votes === 1 ? "response" : "responses"}</p>
        </div>
        <ResultBars results={results} />
        {votes.length > 0 && (
          <VotersTable
            votes={votes}
            options={poll.options}
            truncated={results.total_votes > votes.length}
            filename={poll.slug}
            initial={{ q: first(sp.q), option: first(sp.option), from: first(sp.from), to: first(sp.to) }}
          />
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
          {poll.status === "draft" ? (
            <><span className="text-sm text-muted">Draft: not publicly visible.</span><PollActionButton id={poll.id} action="publish">Publish</PollActionButton></>
          ) : (
            <><span className="text-sm font-medium">Voter's link</span><code className="max-w-full truncate rounded-lg bg-surface px-3 py-1.5 text-xs">{url}</code><CopyButton text={url} /></>
          )}
          {poll.status === "published" && <PollActionButton id={poll.id} action="close" confirm="Close this poll? It will stop accepting votes and can't be reopened.">Close poll</PollActionButton>}
        </div>
      </div>
    </>
  );
}
