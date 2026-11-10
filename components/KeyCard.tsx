"use client";
import { useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Loader2, RefreshCw } from "lucide-react";
import { ScopePicker } from "./ScopePicker";
import { ALL_SCOPES, FULL_SCOPE, GRANULAR_SCOPES } from "@/lib/scopes";
import { api } from "@/lib/client";
import { LocalTime } from "./LocalTime";

type KeyInfo = { prefix: string; scopes: string[]; created_at: string; last_used_at: string | null };

const scopeLabel = (id: string) => (id === FULL_SCOPE ? "Full access" : GRANULAR_SCOPES.find((s) => s.id === id)?.label ?? id);

export function KeyCard({ initial }: { initial: KeyInfo | null }) {
  const [info, setInfo] = useState<KeyInfo | null>(initial);
  const [full, setFull] = useState<string | null>(null); // revealed key value, only held while visible
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [scopes, setScopes] = useState<string[]>(initial?.scopes ?? [FULL_SCOPE]);
  const [editing, setEditing] = useState(!initial);
  const [busy, setBusy] = useState<"" | "gen" | "reveal">("");
  const [error, setError] = useState("");

  async function fetchKey(): Promise<string | null> {
    setBusy("reveal");
    setError("");
    const { ok, data } = await api("/api/keys/reveal", { cache: "no-store" });
    setBusy("");
    if (!ok) {
      setError(data.error ?? "Could not load the key");
      return null;
    }
    return data.key as string;
  }

  async function toggle() {
    if (visible) {
      setVisible(false);
      setFull(null);
      return;
    }
    const k = full ?? (await fetchKey());
    if (k) {
      setFull(k);
      setVisible(true);
    }
  }

  async function copy() {
    const k = full ?? (await fetchKey());
    if (!k) return;
    try {
      await navigator.clipboard.writeText(k);
    } catch {
      window.prompt("Copy your key:", k);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function generate() {
    if (info && !window.confirm("Regenerate your key? The current key and any connected AI apps (OAuth) stop working immediately.")) return;
    setBusy("gen");
    setError("");
    const { ok, data } = await api("/api/keys", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scopes }) });
    setBusy("");
    if (!ok) return setError(data.error ?? "Could not generate a key");
    setInfo(data.key);
    setFull(null);
    setVisible(false);
    setEditing(false);
  }

  const masked = info ? `${info.prefix}${"•".repeat(24)}` : "";

  return (
    <div className="card space-y-5 p-6">
      <div className="flex items-center gap-2"><KeyRound size={18} className="text-brand" /><h2 className="font-semibold">AI access key</h2></div>

      {info && (
        <>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-surface px-3 py-2 text-sm" aria-label="API key">{visible && full ? full : masked}</code>
            <button className="btn-ghost !px-3 !py-2" onClick={toggle} disabled={busy === "reveal"} aria-label={visible ? "Hide key" : "Show key"} title={visible ? "Hide key" : "Show key"}>
              {busy === "reveal" ? <Loader2 size={16} className="animate-spin" /> : visible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <button className="btn-ghost !px-3 !py-2" onClick={copy} disabled={busy === "reveal"} aria-label="Copy key" title="Copy key">
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Last used</dt><dd className="font-medium">{info.last_used_at ? <LocalTime iso={info.last_used_at} variant="relative" /> : "Never"}</dd></div>
            <div><dt className="text-muted">Created</dt><dd className="font-medium"><LocalTime iso={info.created_at} variant="full" /></dd></div>
            <div className="sm:col-span-2"><dt className="text-muted">Permissions</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">{info.scopes.filter((s) => ALL_SCOPES.includes(s)).map((s) => <span key={s} className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs text-brand">{scopeLabel(s)}</span>)}</dd>
            </div>
          </dl>
        </>
      )}

      {(editing || !info) ? (
        <div className="space-y-4 border-t border-line pt-5">
          <p className="text-sm text-muted">{info ? "Choose permissions for the new key. Regenerating revokes the current key and connected AI apps." : "Generate a key to connect Claude Code or any API client. Choose what it may do."}</p>
          <ScopePicker initial={scopes} onChange={setScopes} />
          <div className="flex gap-2">
            <button className="btn-primary" onClick={generate} disabled={busy === "gen" || scopes.length === 0}>{busy === "gen" && <Loader2 size={16} className="animate-spin" />}{info ? "Regenerate key" : "Generate key"}</button>
            {info && <button className="btn-ghost" onClick={() => { setEditing(false); setScopes(info.scopes); }}>Cancel</button>}
          </div>
        </div>
      ) : (
        <button className="btn-ghost" onClick={() => setEditing(true)}><RefreshCw size={14} />Regenerate…</button>
      )}
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
    </div>
  );
}
