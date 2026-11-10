"use client";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { LocalTime } from "./LocalTime";
import type { VoteRecord } from "@/lib/polls";

export type VoterFilters = { q: string; option: string; from: string; to: string };

const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Filterable voters table. Filtering runs in the browser so date ranges use the viewer's local time zone; filters are mirrored into the URL so a view can be shared. */
export function VotersTable({ votes, options, initial, truncated }: { votes: VoteRecord[]; options: { id: string; option_text: string }[]; initial: VoterFilters; truncated: boolean }) {
  const [f, setF] = useState<VoterFilters>({ q: initial.q, option: options.some((o) => o.id === initial.option) ? initial.option : "", from: isDay(initial.from) ? initial.from : "", to: isDay(initial.to) ? initial.to : "" });

  function set(patch: Partial<VoterFilters>) {
    const next = { ...f, ...patch };
    setF(next);
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) qs.set(k, v);
    window.history.replaceState(null, "", qs.size ? `?${qs}` : window.location.pathname);
  }

  const shown = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const from = f.from ? new Date(`${f.from}T00:00:00`).getTime() : -Infinity; // local midnight
    const to = f.to ? new Date(`${f.to}T23:59:59.999`).getTime() : Infinity;
    return votes.filter((v) => {
      const t = new Date(v.created_at).getTime();
      return (!q || (v.voter_name ?? "").toLowerCase().includes(q)) && (!f.option || v.option_ids.includes(f.option)) && t >= from && t <= to;
    });
  }, [votes, f]);

  const active = !!(f.q || f.option || f.from || f.to);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <h2 className="mr-auto text-sm font-semibold">Voters <span className="font-normal text-muted">{active ? `${shown.length} of ${votes.length}` : votes.length}</span></h2>
        <label className="relative">
          <span className="sr-only">Search by name</span>
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !w-48 !py-1.5 !pl-8 text-sm" placeholder="Search name" value={f.q} onChange={(e) => set({ q: e.target.value })} />
        </label>
        <label className="text-xs text-muted">
          <span className="mb-1 block">Voted for</span>
          <select className="input !w-44 !py-1.5 text-sm" value={f.option} onChange={(e) => set({ option: e.target.value })}>
            <option value="">All options</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.option_text}</option>)}
          </select>
        </label>
        <label className="text-xs text-muted"><span className="mb-1 block">From</span><input type="date" className="input !w-40 !py-1.5 text-sm" value={f.from} max={f.to || undefined} onChange={(e) => set({ from: e.target.value })} /></label>
        <label className="text-xs text-muted"><span className="mb-1 block">To</span><input type="date" className="input !w-40 !py-1.5 text-sm" value={f.to} min={f.from || undefined} onChange={(e) => set({ to: e.target.value })} /></label>
        {active && <button className="btn-ghost !px-3 !py-1.5" onClick={() => set({ q: "", option: "", from: "", to: "" })}><X size={14} />Clear</button>}
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-surface text-xs text-muted"><tr><th className="px-3 py-2 font-medium">Name</th><th className="px-3 py-2 font-medium">Voted for</th><th className="px-3 py-2 font-medium">IP</th><th className="px-3 py-2 font-medium">Device</th><th className="px-3 py-2 font-medium">When</th></tr></thead>
          <tbody>
            {shown.map((v) => (
              <tr key={v.id} className="border-t border-line">
                <td className="px-3 py-2">{v.voter_name ?? <span className="text-muted">n/a</span>}</td>
                <td className="px-3 py-2">{v.option_texts.join(", ")}</td>
                <td className="px-3 py-2 tabular-nums">{v.ip_address ?? "n/a"}</td>
                <td className="px-3 py-2">{v.browser ? `${v.browser} · ${v.os} · ${v.device_type}` : "n/a"}</td>
                <td className="whitespace-nowrap px-3 py-2 text-muted"><LocalTime iso={v.created_at} /></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-muted">No voters match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      {truncated && <p className="mt-2 text-xs text-muted">Showing the latest {votes.length} voters only.</p>}
    </div>
  );
}
