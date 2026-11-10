import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound, LayoutList, Plus } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { LogoutButton } from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  return (
    <div className="min-h-screen bg-surface md:flex">
      <aside className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white p-4 md:h-screen md:w-56 md:shrink-0 md:self-start md:overflow-y-auto md:flex-col md:items-stretch md:justify-start md:border-b-0 md:border-r">
        <Logo href="/dashboard" />
        <nav className="flex gap-4 text-sm md:mt-6 md:flex-col md:gap-1">
          <Link href="/dashboard" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><LayoutList size={16} />Polls</Link>
          <Link href="/dashboard/polls/new" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><Plus size={16} />New poll</Link>
          <Link href="/dashboard/connect" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><KeyRound size={16} />Connect AI</Link>
        </nav>
        <div className="space-y-2 md:mt-auto"><p className="hidden max-w-full truncate text-xs text-muted md:block" title={user.email}>{user.email}</p><LogoutButton /></div>
      </aside>
      <main className="mx-auto w-full max-w-4xl flex-1 p-5 md:p-10">{children}</main>
    </div>
  );
}
