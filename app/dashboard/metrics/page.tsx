import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { getMetrics } from "@/lib/metrics";
import { RESPONSES_FOR_SUCCESS } from "@/lib/metrics-summary";

export const dynamic = "force-dynamic";

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted">{detail}</p>
    </div>
  );
}
const rate = (label: string, r: { pct: number | null; n: number; of: number }, unit: string, target: number) => (
  <Stat label={label} value={r.pct === null ? "–" : `${r.pct}%`} detail={`${r.n} of ${r.of} ${unit} · target ${target}%`} />
);

export default async function MetricsPage() {
  const user = await currentUser();
  if (!user || !isAdmin(user.id)) notFound();
  const m = await getMetrics();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Product metrics</h1>
      <p className="mt-1 text-sm text-muted">Accounts: {m.accounts} · polls: {m.polls} · published: {m.publishedPolls}. Demo and test accounts are left out. Weeks start Monday, UTC. Visitor counts are in Vercel → Analytics.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Stat label={`North star: published this week with ${RESPONSES_FOR_SUCCESS}+ responses`} value={String(m.weeks[0].successful)} detail={`Last week: ${m.weeks[1].successful}`} />
        {rate("Published within 24 h of signing up", m.activation, "accounts", 50)}
        {rate(`Published polls with ${RESPONSES_FOR_SUCCESS}+ responses`, m.success, "polls", 60)}
        {rate("Made a second poll within 30 days", m.repeat, "creators", 30)}
        {rate("Created through an assistant", m.assistant, "tracked polls", 50)}
      </div>

      <h2 className="mt-8 text-sm font-semibold">Last 8 weeks</h2>
      <div className="card mt-2 overflow-x-auto">
        <table className="w-full text-left text-sm tabular-nums">
          <thead className="text-xs text-muted"><tr><th className="px-3 py-2 font-medium">Week of</th><th className="px-3 py-2 font-medium">Signups</th><th className="px-3 py-2 font-medium">Published</th><th className="px-3 py-2 font-medium">With {RESPONSES_FOR_SUCCESS}+</th></tr></thead>
          <tbody>{m.weeks.map((w) => <tr key={w.week} className="border-t border-line"><td className="px-3 py-2">{w.week}</td><td className="px-3 py-2">{w.signups}</td><td className="px-3 py-2">{w.published}</td><td className="px-3 py-2">{w.successful}</td></tr>)}</tbody>
        </table>
      </div>

      <h2 className="mt-8 text-sm font-semibold">Link opens and responses</h2>
      {m.opens === null ? (
        <p className="mt-2 text-sm text-muted">Not recording yet: run migration 0008_usage_events.sql in Supabase.</p>
      ) : m.opens.length === 0 ? (
        <p className="mt-2 text-sm text-muted">No link opens recorded yet.</p>
      ) : (
        <ul className="card mt-2 divide-y divide-line text-sm">
          {m.opens.map((p) => <li key={p.id} className="flex justify-between gap-3 px-3 py-2"><span className="min-w-0 [overflow-wrap:anywhere]">{p.title}</span><span className="shrink-0 text-muted">{p.opens} opens · {p.responses} responses</span></li>)}
        </ul>
      )}
      <p className="mt-2 text-xs text-muted">Opens are page loads, not unique people.</p>

      <h2 className="mt-8 text-sm font-semibold">Assistant connections</h2>
      {m.connections.length === 0 ? <p className="mt-2 text-sm text-muted">None yet.</p> : (
        <ul className="card mt-2 divide-y divide-line text-sm">{m.connections.map((c) => <li key={c.app} className="flex justify-between gap-3 px-3 py-2"><span className="min-w-0 truncate">{c.app}</span><span className="shrink-0 text-muted">{c.users} {c.users === 1 ? "account" : "accounts"}</span></li>)}</ul>
      )}
    </>
  );
}
