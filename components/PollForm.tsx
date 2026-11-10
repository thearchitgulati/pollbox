"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Plus, X } from "lucide-react";
import { api } from "@/lib/client";

type Initial = { id: string; title: string; description: string; options: string[]; status: string; locked: boolean; maxChoices: number };

export function PollForm({ initial }: { initial?: Initial }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [options, setOptions] = useState(initial?.options ?? ["", ""]);
  const [maxChoices, setMaxChoices] = useState(initial?.maxChoices ?? 1);
  const [busy, setBusy] = useState<"" | "draft" | "publish">("");
  const [error, setError] = useState("");
  const locked = initial?.locked ?? false;
  const filled = options.filter((o) => o.trim()).length;
  const published = initial && initial.status !== "draft";

  async function submit(publish: boolean) {
    if (busy) return; // Enter pressed again while a save is in flight
    setError("");
    const opts = options.map((o) => o.trim()).filter(Boolean);
    if (!title.trim()) return setError("Please enter a poll title.");
    if (!locked) {
      if (opts.length < 2) return setError("Add at least two options.");
      if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) return setError("Options must be unique.");
    }
    setBusy(publish ? "publish" : "draft");
    const body: Record<string, unknown> = { title, description };
    if (!locked) {
      body.options = opts;
      body.max_choices = Math.min(maxChoices, opts.length);
    }
    const res = initial
      ? await api(`/api/polls/${initial.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(publish && !published ? { ...body, action: "publish" } : body) })
      : await api("/api/polls", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, publish }) });
    setBusy("");
    if (!res.ok) return setError(res.data.error ?? "Something went wrong");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="card max-w-2xl space-y-5 p-6" onSubmit={(e) => { e.preventDefault(); submit(false); }}>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Poll title</label>
        <input className="input" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} placeholder="What should we have for lunch?" />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Description <span className="text-muted">(optional)</span></label>
        <textarea className="input min-h-20" value={description} maxLength={1000} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Options</label>
        {locked && <p className="mb-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">This poll already has votes, so its options can no longer be changed.</p>}
        <div className="space-y-2">
          {options.map((o, i) => (
            <div key={i} className="flex gap-2">
              <input className="input" disabled={locked} value={o} maxLength={120} placeholder={`Option ${i + 1}`} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} />
              <button type="button" aria-label="Remove option" className="btn-ghost !px-3" disabled={locked || options.length <= 2} onClick={() => setOptions(options.filter((_, j) => j !== i))}><X size={16} /></button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-ghost mt-3" disabled={locked || options.length >= 6} onClick={() => setOptions([...options, ""])}><Plus size={16} />Add option</button>
        {options.length >= 6 && !locked && <span className="ml-3 text-xs text-muted">Maximum of 6 options</span>}
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="max-choices">Votes per person</label>
        <span className="relative block max-w-xs">
          <select id="max-choices" className="input appearance-none truncate !pr-9 text-left disabled:opacity-60" disabled={locked} value={Math.min(maxChoices, Math.max(filled, 1))} onChange={(e) => setMaxChoices(Number(e.target.value))}>
            {Array.from({ length: Math.max(filled, 1) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n === 1 ? "One option only (radio buttons)" : `Up to ${n} options (checkboxes)`}</option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
        </span>
        <p className="mt-1.5 text-xs text-muted">Each person can still vote only once. This sets how many options they can tick in that single vote.{locked && " Locked because votes already exist."}</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="flex gap-3 border-t border-line pt-5">
        <button type="submit" className="btn-ghost" disabled={!!busy}>{busy === "draft" && <Loader2 size={16} className="animate-spin" />}{initial ? "Save changes" : "Save draft"}</button>
        {!published && <button type="button" className="btn-primary" disabled={!!busy} onClick={() => submit(true)}>{busy === "publish" && <Loader2 size={16} className="animate-spin" />}Publish</button>}
      </div>
    </form>
  );
}
