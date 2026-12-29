"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/client";

export function DeleteAccount() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!window.confirm("Permanently delete your account, all your polls and every response? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    const res = await api("/api/account", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) });
    if (res.ok) return window.location.assign("/");
    setBusy(false);
    setError(res.data.error ?? "Something went wrong");
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <label className="block text-sm font-medium" htmlFor="delete-password">Your password</label>
      <input id="delete-password" type="password" autoComplete="current-password" required className="input max-w-sm" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <button className="btn-ghost text-rose-600" disabled={busy || !password}>{busy && <Loader2 size={16} className="animate-spin" />}Delete account</button>
    </form>
  );
}
