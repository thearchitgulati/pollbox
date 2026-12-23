import { SearchX } from "lucide-react";

export default function PollNotFound() {
  return (
    <div className="py-10 text-center">
      <SearchX className="mx-auto text-muted" size={32} />
      <h1 className="mt-3 text-xl font-semibold">Poll not found</h1>
      <p className="mt-1 text-sm text-muted">This link may be wrong, or the poll hasn't been published yet.</p>
    </div>
  );
}
