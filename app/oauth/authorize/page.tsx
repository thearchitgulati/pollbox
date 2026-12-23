import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { parseAuthRequest } from "@/lib/oauth";
import { normalizeScopes } from "@/lib/scopes";
import { Logo } from "@/components/Logo";
import { Credit } from "@/components/Credit";
import { ScopePicker } from "@/components/ScopePicker";

export const dynamic = "force-dynamic";

const FIELDS = ["response_type", "client_id", "redirect_uri", "state", "code_challenge", "code_challenge_method", "resource", "scope"];

// Only these messages can appear: the URL carries a code, never the text.
const LOGIN_ERRORS: Record<string, string> = { session: "Your session expired. Sign in again.", scope: "Choose at least one permission to grant." };

export default async function Authorize({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const parsed = parseAuthRequest(get);

  const user = await currentUser();
  if (!user && parsed.ok) {
    const q = new URLSearchParams();
    for (const f of FIELDS) { const v = get(f); if (v) q.set(f, v); }
    redirect(`/login?next=${encodeURIComponent(`/oauth/authorize?${q}`)}`);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-8">
      <div className="card w-full max-w-md space-y-5 p-7">
        <Logo />
        {!parsed.ok ? (
          <>
            <h1 className="text-xl font-semibold tracking-tight">Can't authorize</h1>
            <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{parsed.error}</p>
          </>
        ) : (
          <form method="POST" action="/api/oauth/authorize" className="space-y-5">
            {FIELDS.map((f) => get(f) && <input key={f} type="hidden" name={f} value={get(f)} />)}
            <div>
              <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><ShieldCheck size={20} className="text-brand" />Connect {parsed.req.client_name}</h1>
              <p className="mt-2 text-sm text-muted">Signed in as <b>{user?.email}</b>. This app will act on your PollBox polls. Choose what it may do.</p>
              <p className="mt-2 break-all text-xs text-muted">Returns to: {new URL(parsed.req.redirect_uri).origin}</p>
            </div>
            <ScopePicker name="granted_scope" initial={normalizeScopes(parsed.req.scope)} />
            {LOGIN_ERRORS[get("login_error") ?? ""] && <p role="alert" className="text-sm text-rose-600">{LOGIN_ERRORS[get("login_error")!]}</p>}
            <div className="flex gap-3">
              <button name="decision" value="deny" formNoValidate className="btn-ghost flex-1">Deny</button>
              <button name="decision" value="approve" className="btn-primary flex-1">Approve</button>
            </div>
          </form>
        )}
      </div>
      <Credit />
    </main>
  );
}
