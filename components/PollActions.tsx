"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/client";

export function PollActionButton({ id, action, children, confirm }: { id: string; action: "publish" | "close"; children: React.ReactNode; confirm?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    setError("");
    const res = await api(`/api/polls/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action }) });
    setBusy(false);
    if (!res.ok) return setError(res.data.error ?? "Something went wrong");
    router.refresh();
  }
  return (
    <span className="inline-flex max-w-xs flex-col">
      <button className="btn-ghost !px-3 !py-1.5" onClick={go} disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />}{children}</button>
      {error && <span className="mt-1 text-xs text-rose-600">{error}</span>}
    </span>
  );
}
