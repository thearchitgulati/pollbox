"use client";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { MIN_VOLUME_TO_SHOW_TOTAL } from "@/lib/voting";

type Props = {
  slug: string;
  options: { id: string; option_text: string }[];
  /** Option this browser already voted for, if any. */
  votedOptionId: string | null;
  closed: boolean;
  totalVotes: number;
};

export function VoteForm({ slug, options, votedOptionId, closed, totalVotes }: Props) {
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState<string | null>(votedOptionId);
  const [total, setTotal] = useState(totalVotes);
  const [justVoted, setJustVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function vote() {
    if (!selected) return setError("Please choose an option first.");
    if (!name.trim()) return setError("Please enter your name.");
    setBusy(true);
    setError("");
    const res = await fetch("/api/vote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, optionId: selected, name }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setChosen(selected);
      setTotal(data.total_votes);
      setJustVoted(true);
    } else if (data.outcome === "already_voted" || data.outcome === "closed") {
      window.location.reload(); // the server renders the correct read-only view
    } else setError(data.error ?? "Something went wrong");
  }

  // Already voted, or the poll is closed: read-only list with the visitor's pick marked. No counts or percentages.
  if (chosen || closed) {
    return (
      <div className="space-y-3">
        {justVoted && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700"><CheckCircle2 size={18} />Thanks, your vote has been recorded.</p>}
        {chosen && !justVoted && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand">This poll can only be voted once per user, and you've already voted.</p>}
        <ul className="space-y-3">
          {options.map((o) => {
            const mine = o.id === chosen;
            return (
              <li key={o.id} className={`flex items-center gap-3 rounded-xl border p-4 ${mine ? "border-brand bg-brand-soft font-medium" : "border-line text-muted"}`}>
                {mine ? <CheckCircle2 size={18} className="shrink-0 text-brand" /> : <span className="h-[18px] w-[18px] shrink-0 rounded-full border border-line" />}
                <span className="text-[15px]">{o.option_text}</span>
                {mine && <span className="ml-auto text-xs text-brand">Your vote</span>}
              </li>
            );
          })}
        </ul>
        {total >= MIN_VOLUME_TO_SHOW_TOTAL && <p className="text-sm text-muted">{total} votes total</p>}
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
      <div className="pt-2">
        <label className="mb-1.5 block text-sm font-medium" htmlFor="voter-name">Your name</label>
        <input id="voter-name" className="input" maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" />
      </div>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <button className="btn-primary w-full !py-3" onClick={vote} disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Submit vote</button>
    </div>
  );
}
