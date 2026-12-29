"use client";
import { useMemo, useState } from "react";
import { ChevronDown, Download, Search, X } from "lucide-react";
import { LocalTime } from "./LocalTime";
import { DeleteButton } from "./DeleteButton";
import type { VoteRecord } from "@/lib/polls";

export type VoterFilters = { q: string; option: string; from: string; to: string };

const EMPTY: VoterFilters = { q: "", option: "", from: "", to: "" };

/** Filterable respondents table. Always opens showing everyone; filtering runs in the browser so date ranges use the viewer's local time zone. */
export function VotersTable({ pollId, votes, options, truncated, filename }: { pollId: string; votes: VoteRecord[]; options: { id: string; option_text: string }[]; truncated: boolean; filename: string }) {
  const [f, setF] = useState<VoterFilters>(EMPTY);
  const set = (patch: Partial<VoterFilters>) => setF((cur) => ({ ...cur, ...patch }));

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
    a.download = `${filename}-respondents.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const remove = (v: VoteRecord) => (
    <DeleteButton url={`/api/polls/${pollId}/responses/${v.id}`} label={`Delete response from ${v.voter_name ?? "unnamed respondent"}`} confirm="Permanently delete this response? This cannot be undone." />
  );

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Respondents <span className="font-normal text-muted">{active ? `${shown.length} of ${votes.length}` : votes.length}</span></h2>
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
          <span className="relative block">
            <select className="input appearance-none truncate !py-2 !pr-9 text-left text-sm text-ink" title={options.find((o) => o.id === f.option)?.option_text ?? "All options"} value={f.option} onChange={(e) => set({ option: e.target.value })}>
              <option value="">All options</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.option_text}</option>)}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </span>
        </label>
        <label className="block text-xs text-muted"><span className="mb-1 block">From</span><input type="date" className="input !py-2 text-sm" value={f.from} max={f.to || undefined} onChange={(e) => set({ from: e.target.value })} /></label>
        <label className="block text-xs text-muted"><span className="mb-1 block">To</span><input type="date" className="input !py-2 text-sm" value={f.to} min={f.from || undefined} onChange={(e) => set({ to: e.target.value })} /></label>
        <button className="btn-ghost !py-2 sm:col-span-2 lg:col-span-1" onClick={() => setF(EMPTY)} disabled={!active}><X size={14} />Clear</button>
      </div>

      {/* Phones: one card per respondent. The wide table is for sm and up. */}
      <ul className="space-y-2 sm:hidden">
        {shown.map((v) => (
          <li key={v.id} className="rounded-xl border border-line p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{v.voter_name ?? <span className="text-muted">n/a</span>}</span>
              <span className="flex shrink-0 items-center gap-1 text-xs text-muted"><LocalTime iso={v.created_at} />{remove(v)}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">{v.option_texts.map((t, i) => <span key={i} className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs text-brand [overflow-wrap:anywhere]">{t}</span>)}</div>
            <p className="mt-2 text-xs text-muted [overflow-wrap:anywhere]">{v.browser ? `${v.browser} · ${v.os} · ${v.device_type}` : "Device n/a"} · {v.ip_address ?? "IP n/a"}</p>
          </li>
        ))}
        {shown.length === 0 && <li className="rounded-xl border border-line px-3 py-6 text-center text-sm text-muted">No respondents match these filters.</li>}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-line sm:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-surface text-xs text-muted"><tr><th className="px-3 py-2 font-medium">Name</th><th className="px-3 py-2 font-medium">Voted for</th><th className="px-3 py-2 font-medium">IP</th><th className="px-3 py-2 font-medium">Device</th><th className="px-3 py-2 font-medium">When</th><th className="px-3 py-2"><span className="sr-only">Delete</span></th></tr></thead>
          <tbody>
            {shown.map((v) => (
              <tr key={v.id} className="border-t border-line">
                <td className="max-w-[12rem] px-3 py-2 [overflow-wrap:anywhere]">{v.voter_name ?? <span className="text-muted">n/a</span>}</td>
                <td className="max-w-[16rem] px-3 py-2 [overflow-wrap:anywhere]">{v.option_texts.join(", ")}</td>
                <td className="whitespace-nowrap px-3 py-2 tabular-nums">{v.ip_address ?? "n/a"}</td>
                <td className="px-3 py-2">{v.browser ? `${v.browser} · ${v.os} · ${v.device_type}` : "n/a"}</td>
                <td className="whitespace-nowrap px-3 py-2 text-muted"><LocalTime iso={v.created_at} /></td>
                <td className="px-1">{remove(v)}</td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">No respondents match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      {truncated && <p className="mt-2 text-xs text-muted">Showing the latest {votes.length} respondents only.</p>}
    </div>
  );
}
