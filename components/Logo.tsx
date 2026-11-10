import Link from "next/link";
import { BarChart3 } from "lucide-react";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-white"><BarChart3 size={16} /></span>
      PollBox
    </Link>
  );
}
