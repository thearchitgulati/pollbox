const styles = {
  draft: "bg-surface text-muted border-line",
  published: "bg-emerald-50 text-emerald-700 border-emerald-200",
  closed: "bg-rose-50 text-rose-700 border-rose-200",
} as const;

export function StatusBadge({ status }: { status: keyof typeof styles }) {
  return <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${styles[status]}`}>{status}</span>;
}
