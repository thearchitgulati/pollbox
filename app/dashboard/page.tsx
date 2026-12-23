import Link from "next/link";
import { BarChart3, Pencil, Plus, Sparkles } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { listPolls, publicUrl } from "@/lib/polls";
import { LocalTime } from "@/components/LocalTime";
import { StatusBadge } from "@/components/StatusBadge";
import { CopyButton } from "@/components/CopyButton";
import { PollActionButton } from "@/components/PollActions";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = (await currentUser())!;
  const polls = await listPolls(user.id);
  return (
    <>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Your polls</h1>
        <Link href="/dashboard/polls/new" className="btn-primary"><Plus size={16} />Create poll</Link>
      </div>
      {polls.length === 0 ? (
        <div className="card p-10 text-center">
          <Sparkles className="mx-auto text-brand" />
          <h2 className="mt-3 font-semibold">No polls yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Create your first poll here, or ask your AI assistant: “Create a poll asking my team which day works best for our weekly meeting.”</p>
          <Link href="/dashboard/polls/new" className="btn-primary mt-5">Create your first poll</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {polls.map((p) => (
            <li key={p.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="min-w-0 break-words font-semibold [overflow-wrap:anywhere]">{p.title}</h2>
                    <StatusBadge status={p.status} />
                    {p.is_demo && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand">demo</span>}
                  </div>
                  <p className="mt-1 text-sm text-muted">{p.total_votes} {p.total_votes === 1 ? "vote" : "votes"} · created <LocalTime iso={p.created_at} variant="date" /></p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/dashboard/polls/${p.id}/results`} className="btn-ghost !px-3 !py-1.5"><BarChart3 size={14} />Results</Link>
                {p.status !== "draft" && <CopyButton text={publicUrl(p.slug)} />}
                {p.status !== "closed" && <Link href={`/dashboard/polls/${p.id}/edit`} className="btn-ghost !px-3 !py-1.5"><Pencil size={14} />Edit</Link>}
                {p.status === "draft" && <PollActionButton id={p.id} action="publish">Publish</PollActionButton>}
                {p.status === "published" && <PollActionButton id={p.id} action="close" confirm="Close this poll? It will stop accepting votes and can't be reopened.">Close poll</PollActionButton>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
