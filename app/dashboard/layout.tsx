import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutList, Plus } from "lucide-react";
import { isOwner } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { LogoutButton } from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!(await isOwner())) redirect("/login");
  return (
    <div className="min-h-screen bg-surface md:flex">
      <aside className="flex items-center justify-between gap-4 border-b border-line bg-white p-4 md:min-h-screen md:w-56 md:flex-col md:items-stretch md:justify-start md:border-b-0 md:border-r">
        <Logo href="/dashboard" />
        <nav className="flex gap-4 text-sm md:mt-6 md:flex-col md:gap-1">
          <Link href="/dashboard" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><LayoutList size={16} />Polls</Link>
          <Link href="/dashboard/polls/new" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface"><Plus size={16} />New poll</Link>
        </nav>
        <div className="md:mt-auto"><LogoutButton /></div>
      </aside>
      <main className="mx-auto w-full max-w-4xl flex-1 p-5 md:p-10">{children}</main>
    </div>
  );
}
