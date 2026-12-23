"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button className="flex min-h-10 items-center gap-2 whitespace-nowrap text-sm text-muted hover:text-ink" onClick={async () => { await fetch("/api/logout", { method: "POST" }).catch(() => {}); router.push("/login"); router.refresh(); }}>
      <LogOut size={14} />Sign out
    </button>
  );
}
