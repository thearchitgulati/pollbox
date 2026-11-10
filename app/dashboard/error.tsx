"use client";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="card mx-auto max-w-md p-10 text-center">
      <AlertTriangle className="mx-auto text-rose-500" />
      <h1 className="mt-3 text-lg font-semibold">Something went wrong</h1>
      <p className="mt-1 text-sm text-muted">We couldn't load this page. This is usually temporary.</p>
      <button className="btn-primary mt-5" onClick={reset}>Try again</button>
    </div>
  );
}
