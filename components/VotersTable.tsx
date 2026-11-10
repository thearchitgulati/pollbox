"use client";
import { useMemo, useState } from "react";
import { Download, Search, X } from "lucide-react";
import { LocalTime } from "./LocalTime";
import type { VoteRecord } from "@/lib/polls";

export type VoterFilters = { q: string; option: string; from: string; to: string };

const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Filterable voters table. Filtering runs in the browser so date ranges use the viewer's local time zone; filters are mirrored into the URL so a view can be shared. */
export function VotersTable({ votes, options, initial, truncated, filename }: { votes: VoteRecord[]; options: { id: string; option_text: string }[]; initial: VoterFilters; truncated: boolean; filename: string }) {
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

  /** Exports the rows currently shown. Cells starting with = + - @ are prefixed so spreadsheets can't run voter-supplied text as a formula. */
  function exportCsv() {
    const cell = (v: string | null) => {
      let t = v ?? "";
      if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
      return `"${t.replace(/"/g, '""')}"`;
    };
    const rows = [["Name", "Voted for", "IP address", "Browser", "OS", "Device type", "Voted at (UTC)"], ...shown.map((v) => [v.voter_name, v.option_texts.join("; "), v.ip_address, v.browser, v.os, v.device_type, v.created_at])];
    const blob = new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${filename}-voters.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Voters <span className="font-normal text-muted">{active ? `${shown.length} of ${votes.length}` : votes.length}</span></h2>
        <button className="btn-ghost !px-3 !py-1.5" onClick={exportCsv} disabled={shown.length === 0}><Download size={14} />Export CSV</button>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_1fr_1fr_auto] lg:items-end">
        <label className="block text-xs text-muted">
          <span className="mb-1 block">Name</span>
          <span className="relative block">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
            <input className="input !py-2 !pl-8 text-sm" placeholder="Search name" value={f.q} onChange={(e) => set({ q: e.target.value })} />
          </span>
        </label>
        <label className="block text-xs text-muted">
          <span className="mb-1 block">Voted for</span>
          <select className="input !py-2 text-sm" value={f.option} onChange={(e) => set({ option: e.target.value })}>
            <option value="">All options</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.option_text}</option>)}
          </select>
        </label>
        <label className="block text-xs text-muted"><span className="mb-1 block">From</span><input type="date" className="input !py-2 text-sm" value={f.from} max={f.to || undefined} onChange={(e) => set({ from: e.target.value })} /></label>
        <label className="block text-xs text-muted"><span className="mb-1 block">To</span><input type="date" className="input !py-2 text-sm" value={f.to} min={f.from || undefined} onChange={(e) => set({ to: e.target.value })} /></label>
        <button className="btn-ghost !py-2 sm:col-span-2 lg:col-span-1" onClick={() => set({ q: "", option: "", from: "", to: "" })} disabled={!active}><X size={14} />Clear</button>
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
