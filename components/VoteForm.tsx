"use client";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { MIN_VOLUME_TO_SHOW_TOTAL } from "@/lib/voting";
import { api } from "@/lib/client";

type Props = {
  slug: string;
  options: { id: string; option_text: string }[];
  /** Options this browser already voted for (empty if it hasn't voted). */
  votedOptionIds: string[];
  /** How many options a voter may pick; above 1 the options render as checkboxes. */
  maxChoices: number;
  closed: boolean;
  totalVotes: number;
};

export function VoteForm({ slug, options, votedOptionIds, maxChoices, closed, totalVotes }: Props) {
  const multi = maxChoices > 1;
  const [selected, setSelected] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState<string[]>(votedOptionIds);
  const [total, setTotal] = useState(totalVotes);
  const [justVoted, setJustVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function vote() {
    if (selected.length === 0) return setError(multi ? "Please choose at least one option." : "Please choose an option first.");
    if (!name.trim()) return setError("Please enter your name.");
    setBusy(true);
    setError("");
    const { ok, data } = await api("/api/vote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, optionIds: selected, name }) });
    setBusy(false);
    if (ok) {
      setChosen(selected);
      setTotal(data.total_votes);
      setJustVoted(true);
    } else if (data.outcome === "already_voted" || data.outcome === "closed") {
      window.location.reload(); // the server renders the correct read-only view
    } else setError(data.error ?? "Something went wrong");
  }

  async function remove() {
    if (!window.confirm("Remove your response and the details saved with it?")) return;
    setBusy(true);
    const res = await api("/api/vote", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug }) });
    if (res.ok || res.status === 404) return window.location.reload();
    setBusy(false);
    setError(res.data.error ?? "Something went wrong");
  }

  // Already voted, or the poll is closed: read-only list with the visitor's pick marked. No counts or percentages.
  if (chosen.length > 0 || closed) {
    return (
      <div className="space-y-3">
        {justVoted && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700"><CheckCircle2 size={18} />Thanks, your vote has been recorded.</p>}
        {chosen.length > 0 && !justVoted && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand">This poll allows one vote per browser, and you've already voted.</p>}
        <ul className="space-y-3">
          {options.map((o) => {
            const mine = chosen.includes(o.id);
            return (
              <li key={o.id} className={`flex items-center gap-3 rounded-xl border p-4 ${mine ? "border-brand bg-brand-soft font-medium" : "border-line text-muted"}`}>
                {mine ? <CheckCircle2 size={18} className="shrink-0 text-brand" /> : <span className="h-[18px] w-[18px] shrink-0 rounded-full border border-line" />}
                <span className="text-[15px]">{o.option_text}</span>
                {mine && <span className="ml-auto text-xs text-brand">{multi ? "Your choice" : "Your vote"}</span>}
              </li>
            );
          })}
        </ul>
        {total >= MIN_VOLUME_TO_SHOW_TOTAL && <p className="text-sm text-muted">{total} votes total</p>}
        {chosen.length > 0 && <button className="min-h-10 text-sm text-muted underline underline-offset-4 hover:text-ink" onClick={remove} disabled={busy}>Remove my response</button>}
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      </div>
    );
  }

  const atLimit = multi && selected.length >= maxChoices;
  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : multi ? (cur.length < maxChoices ? [...cur, id] : cur) : [id]));

  return (
    <div className="space-y-3">
      {multi && <p className="text-sm text-muted">Select up to {maxChoices} options ({selected.length} selected).</p>}
      {options.map((o) => {
        const on = selected.includes(o.id);
        const disabled = multi && !on && atLimit;
        return (
          <label key={o.id} className={`flex items-center gap-3 rounded-xl border p-4 transition ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"} ${on ? "border-brand bg-brand-soft" : "border-line hover:bg-surface"}`}>
            <input type={multi ? "checkbox" : "radio"} name="option" className="h-4 w-4" checked={on} disabled={disabled} onChange={() => toggle(o.id)} />
            <span className="text-[15px]">{o.option_text}</span>
          </label>
        );
      })}
      <div className="pt-2">
        <label className="mb-1.5 block text-sm font-medium" htmlFor="voter-name">Your name</label>
        <input id="voter-name" className="input" maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" />
      </div>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <p className="text-xs text-muted">One vote per browser. Your name, answer, browser and device type are saved and shown to the person who created this poll. You can remove your response from this page later.</p>
      <button className="btn-primary w-full !py-3" onClick={vote} disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Submit vote</button>
    </div>
  );
}
