import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, KeyRound, LayoutList, Plus, UserRound } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { Logo } from "@/components/Logo";
import { Credit } from "@/components/Credit";
import { LogoutButton } from "@/components/LogoutButton";
import { MobileNav } from "@/components/MobileNav";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  return (
    <div className="min-h-screen bg-surface md:flex">
      <MobileNav email={user.email} admin={isAdmin(user.id)} />
      <aside className="hidden border-r border-line bg-panel p-4 md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:self-start md:overflow-y-auto">
        <Logo href="/dashboard" />
        <nav className="mt-6 flex flex-col gap-1 text-sm">
          <Link href="/dashboard" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><LayoutList size={16} />Polls</Link>
          <Link href="/dashboard/polls/new" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><Plus size={16} />New poll</Link>
          <Link href="/dashboard/connect" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><KeyRound size={16} />Connect AI</Link>
          <Link href="/dashboard/account" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><UserRound size={16} />Account</Link>
          {isAdmin(user.id) && <Link href="/dashboard/metrics" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><BarChart3 size={16} />Metrics</Link>}
        </nav>
        <div className="mt-auto space-y-2"><p className="max-w-full truncate text-xs text-muted" title={user.email}>{user.email}</p><LogoutButton /><Credit className="border-t border-line pt-3" /></div>
      </aside>
      <main className="min-w-0 mx-auto w-full max-w-4xl flex-1 p-5 md:p-10">
        {children}
        <Credit className="mt-10 text-center md:hidden" />
      </main>
    </div>
  );
}
