import { Credit } from "@/components/Credit";
import { Logo } from "@/components/Logo";

export default function PublicPollLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-surface px-4 py-8 sm:py-14">
      <div className="mx-auto max-w-xl">
        <div className="card p-6 sm:p-9">{children}</div>
        <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted">Made with <Logo /></p>
        <Credit className="mt-3 text-center" />
      </div>
    </main>
  );
}
