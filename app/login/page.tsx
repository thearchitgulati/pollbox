"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Logo } from "@/components/Logo";

export default function LoginPage() {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ secret }) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? "Login failed");
    router.push("/dashboard");
    router.refresh();
  }
  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7">
        <Logo />
        <h1 className="pt-2 text-xl font-semibold tracking-tight">Owner access</h1>
        <p className="text-sm text-muted">Enter the owner access key to manage polls.</p>
        <input type="password" className="input" placeholder="Access key" value={secret} onChange={(e) => setSecret(e.target.value)} autoFocus />
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <button className="btn-primary w-full" disabled={busy || !secret}>{busy && <Loader2 size={16} className="animate-spin" />}Continue</button>
      </form>
    </main>
  );
}
