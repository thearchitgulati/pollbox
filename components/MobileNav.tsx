"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, KeyRound, LayoutList, Menu, Plus, UserRound, X } from "lucide-react";
import { Logo } from "./Logo";
import { LogoutButton } from "./LogoutButton";

const LINKS = [
  { href: "/dashboard", label: "Polls", Icon: LayoutList },
  { href: "/dashboard/polls/new", label: "New poll", Icon: Plus },
  { href: "/dashboard/connect", label: "Connect AI", Icon: KeyRound },
  { href: "/dashboard/account", label: "Account", Icon: UserRound },
];

/** Phone header with a hamburger menu. The desktop sidebar takes over from the md breakpoint. */
export function MobileNav({ email, admin }: { email: string; admin: boolean }) {
  const links = admin ? [...LINKS, { href: "/dashboard/metrics", label: "Metrics", Icon: BarChart3 }] : LINKS;
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]); // close after navigating
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-panel md:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <Logo href="/dashboard" />
        <button
          className="grid h-10 w-10 place-items-center rounded-lg text-ink hover:bg-surface"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <>
          {/* tap outside the panel to close */}
          <button aria-hidden tabIndex={-1} className="fixed inset-0 top-[57px] -z-10 cursor-default bg-black/20" onClick={() => setOpen(false)} />
          <nav id="mobile-menu" className="border-t border-line bg-panel px-3 py-2 shadow-lg">
            {links.map(({ href, label, Icon }) => (
              <Link key={href} href={href} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] hover:bg-surface ${pathname === href ? "bg-brand-soft font-medium text-brand" : ""}`}>
                <Icon size={18} />{label}
              </Link>
            ))}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-line px-3 py-3">
              <span className="min-w-0 truncate text-xs text-muted" title={email}>{email}</span>
              <LogoutButton />
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
