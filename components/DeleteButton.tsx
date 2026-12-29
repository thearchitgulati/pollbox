"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { api } from "@/lib/client";

/** Confirms, sends DELETE to `url`, then goes to `redirectTo` or refreshes. With no children it is an icon button. */
export function DeleteButton({ url, label, confirm, redirectTo, children }: { url: string; label: string; confirm: string; redirectTo?: string; children?: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    if (!window.confirm(confirm)) return;
    setBusy(true);
    setError("");
    const res = await api(url, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return setError(res.data.error ?? "Something went wrong");
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }
  const icon = busy ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />;
  return (
    <span className="inline-flex flex-col">
      <button aria-label={label} title={label} onClick={go} disabled={busy} className={children ? "btn-ghost !px-3 !py-1.5 text-rose-600" : "grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-surface hover:text-rose-600"}>
        {icon}{children}
      </button>
      {error && <span role="alert" className="mt-1 text-xs text-rose-600">{error}</span>}
    </span>
  );
}
