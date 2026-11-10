import Link from "next/link";
import { SearchX } from "lucide-react";

export default function DashboardNotFound() {
  return (
    <div className="card mx-auto max-w-md p-10 text-center">
      <SearchX className="mx-auto text-muted" />
      <h1 className="mt-3 text-lg font-semibold">Poll not found</h1>
      <p className="mt-1 text-sm text-muted">It may have been removed, or it belongs to another account.</p>
      <Link href="/dashboard" className="btn-primary mt-5">Back to your polls</Link>
    </div>
  );
}
