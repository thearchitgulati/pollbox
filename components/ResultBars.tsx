import type { PollResults } from "@/lib/polls";

export function ResultBars({ results, highlightId }: { results: PollResults; highlightId?: string }) {
  if (results.total_votes === 0) {
    return <p className="rounded-xl bg-surface p-4 text-sm text-muted">No votes yet. Results will appear here once people start voting.</p>;
  }
  const max = Math.max(...results.options.map((o) => o.votes));
  return (
    <ul className="space-y-3">
      {results.options.map((o) => (
        <li key={o.option_id}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className={`min-w-0 [overflow-wrap:anywhere] ${o.option_id === highlightId ? "font-semibold" : ""}`}>{o.option_text}</span>
            <span className="shrink-0 tabular-nums text-muted">{o.votes} · {o.percentage}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface">
            <div className={`h-full rounded-full ${o.votes === max ? "bg-brand" : "bg-brand/40"}`} style={{ width: `${o.percentage}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
