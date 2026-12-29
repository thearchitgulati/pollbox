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
import { DeleteButton } from "@/components/DeleteButton";

export const dynamic = "force-dynamic";

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
      <Link href="/dashboard" className="mb-3 inline-flex min-h-10 items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft size={14} />All polls</Link>
      <div className="card space-y-6 p-7">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="min-w-0 break-words text-xl font-semibold tracking-tight [overflow-wrap:anywhere]">{poll.title}</h1><StatusBadge status={poll.status} /></div>
          {poll.description && <p className="mt-1 whitespace-pre-line break-words text-sm text-muted [overflow-wrap:anywhere]">{poll.description}</p>}
        </div>
        <div className="rounded-xl bg-surface p-4">
          <p className="text-3xl font-semibold tabular-nums">{results.total_votes}</p>
          <p className="text-sm text-muted">total {results.total_votes === 1 ? "response" : "responses"}</p>
        </div>
        <ResultBars results={results} />
        {votes.length > 0 && (
          <VotersTable
            pollId={poll.id}
            votes={votes}
            options={poll.options}
            truncated={results.total_votes > votes.length}
            filename={poll.slug}
          />
        )}
        <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
          {poll.status === "draft" ? (
            <div className="flex flex-wrap items-center gap-3"><span className="text-sm text-muted">Draft: not publicly visible.</span><PollActionButton id={poll.id} action="publish">Publish</PollActionButton></div>
          ) : (
            <>
              <div className="flex min-w-0 items-center gap-2 sm:flex-1">
                <span className="shrink-0 whitespace-nowrap text-sm font-medium">Respondent's link</span>
                <code className="min-w-0 flex-1 truncate rounded-lg bg-surface px-3 py-1.5 text-xs" title={url}>{url}</code>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                <CopyButton text={url} />
                {poll.status === "published" && <PollActionButton id={poll.id} action="close" confirm="Close this poll? It will stop accepting votes and can't be reopened.">Close poll</PollActionButton>}
              </div>
            </>
          )}
        </div>
        <div className="flex justify-end border-t border-line pt-4">
          <DeleteButton url={`/api/polls/${poll.id}`} label="Delete poll" redirectTo="/dashboard" confirm="Permanently delete this poll and all its responses? This cannot be undone.">Delete poll</DeleteButton>
        </div>
      </div>
    </>
  );
}
