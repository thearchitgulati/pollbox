import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { getPoll, getResults, listVotes, publicUrl } from "@/lib/polls";
import { PollError } from "@/lib/supabase";
import { StatusBadge } from "@/components/StatusBadge";
import { ResultBars } from "@/components/ResultBars";
import { CopyButton } from "@/components/CopyButton";
import { PollActionButton } from "@/components/PollActions";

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
          <div>
            <h2 className="mb-2 text-sm font-semibold">Voters</h2>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-surface text-xs text-muted"><tr><th className="px-3 py-2 font-medium">Name</th><th className="px-3 py-2 font-medium">Voted for</th><th className="px-3 py-2 font-medium">IP</th><th className="px-3 py-2 font-medium">Device</th><th className="px-3 py-2 font-medium">When</th></tr></thead>
                <tbody>
                  {votes.map((v) => (
                    <tr key={v.id} className="border-t border-line">
                      <td className="px-3 py-2">{v.voter_name ?? <span className="text-muted">n/a</span>}</td>
                      <td className="px-3 py-2">{v.option_texts.join(", ")}</td>
                      <td className="px-3 py-2 tabular-nums">{v.ip_address ?? "n/a"}</td>
                      <td className="px-3 py-2">{v.browser ? `${v.browser} · ${v.os} · ${v.device_type}` : "n/a"}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-muted">{new Date(v.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
          {poll.status === "draft" ? (
            <><span className="text-sm text-muted">Draft: not publicly visible.</span><PollActionButton id={poll.id} action="publish">Publish</PollActionButton></>
          ) : (
            <><code className="max-w-full truncate rounded-lg bg-surface px-3 py-1.5 text-xs">{url}</code><CopyButton text={url} /></>
          )}
          {poll.status === "published" && <PollActionButton id={poll.id} action="close" confirm="Close this poll? It will stop accepting votes and can't be reopened.">Close poll</PollActionButton>}
        </div>
      </div>
    </>
  );
}
