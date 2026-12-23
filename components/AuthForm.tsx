"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Credit } from "@/components/Credit";

/** Shared sign-in / sign-up form. `next` is a same-site path to return to afterwards (e.g. the OAuth consent page). */
export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  const nextQs = next ? `?next=${encodeURIComponent(next)}` : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch(`/api/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? "Something went wrong");
    // A full navigation for OAuth so the consent page is requested fresh with the new cookie.
    if (next) window.location.assign(next);
    else {
      router.push("/dashboard");
      router.refresh();
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-8">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7">
        <Logo />
        <h1 className="pt-2 text-xl font-semibold tracking-tight">{signup ? "Create your account" : "Sign in"}</h1>
        <p className="text-sm text-muted">{signup ? "Create polls from the dashboard or by chatting with your AI assistant." : "Sign in to manage your polls and AI access key."}</p>
        <input type="email" className="input" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus required />
        <input type="password" className="input" placeholder={signup ? "Password (min 8 characters)" : "Password"} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        <button className="btn-primary w-full" disabled={busy || !email || !password}>{busy && <Loader2 size={16} className="animate-spin" />}{signup ? "Create account" : "Sign in"}</button>
        <p className="text-center text-sm text-muted">
          {signup ? <>Already have an account? <Link className="text-brand" href={`/login${nextQs}`}>Sign in</Link></> : <>New here? <Link className="text-brand" href={`/signup${nextQs}`}>Create an account</Link></>}
        </p>
      </form>
      <Credit />
    </main>
  );
}
