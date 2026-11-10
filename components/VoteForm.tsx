"use client";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { ResultBars } from "./ResultBars";
import type { PollResults } from "@/lib/polls";

type Props = { slug: string; options: { id: string; option_text: string }[]; initialResults: PollResults | null };

export function VoteForm({ slug, options, initialResults }: Props) {
  const [selected, setSelected] = useState("");
  const [results, setResults] = useState<PollResults | null>(initialResults);
  const [justVoted, setJustVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function vote() {
    if (!selected) return setError("Please choose an option first.");
    setBusy(true);
    setError("");
    const res = await fetch("/api/vote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, optionId: selected }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setResults(data.results);
      setJustVoted(true);
    } else if (data.outcome === "already_voted" || data.outcome === "closed") {
      // refresh results so the visitor still sees the current state
      setError(data.error);
      window.location.reload();
    } else setError(data.error ?? "Something went wrong");
  }

  if (results) {
    return (
      <div className="space-y-5">
        {justVoted && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700"><CheckCircle2 size={18} />Thanks, your vote has been recorded.</p>}
        <ResultBars results={results} />
        <p className="text-sm text-muted">{results.total_votes} {results.total_votes === 1 ? "vote" : "votes"} total</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {options.map((o) => (
        <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${selected === o.id ? "border-brand bg-brand-soft" : "border-line hover:bg-surface"}`}>
          <input type="radio" name="option" className="h-4 w-4 accent-[#4f46e5]" checked={selected === o.id} onChange={() => setSelected(o.id)} />
          <span className="text-[15px]">{o.option_text}</span>
        </label>
      ))}
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <button className="btn-primary w-full !py-3" onClick={vote} disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Submit vote</button>
    </div>
  );
}
