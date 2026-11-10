import { ShieldCheck } from "lucide-react";
import { isOwner } from "@/lib/auth";
import { parseAuthRequest } from "@/lib/oauth";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

const FIELDS = ["response_type", "client_id", "redirect_uri", "state", "code_challenge", "code_challenge_method", "resource", "scope"];

export default async function Authorize({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const parsed = parseAuthRequest(get);
  const owner = await isOwner();

  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4">
      <div className="card w-full max-w-md space-y-5 p-7">
        <Logo />
        {!parsed.ok ? (
          <>
            <h1 className="text-xl font-semibold tracking-tight">Can't authorize</h1>
            <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{get("error_text") ?? parsed.error}</p>
          </>
        ) : (
          <form method="POST" action="/api/oauth/authorize" className="space-y-5">
            {FIELDS.map((f) => get(f) && <input key={f} type="hidden" name={f} value={get(f)} />)}
            <div>
              <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight"><ShieldCheck size={20} className="text-brand" />Connect {parsed.req.client_name}</h1>
              <p className="mt-2 text-sm text-muted">This app is asking to manage your PollBox polls: create, edit, publish and close them, and read results. It will not be able to see your access key.</p>
              <p className="mt-2 break-all text-xs text-muted">Returns to: {new URL(parsed.req.redirect_uri).origin}</p>
            </div>
            {!owner && (
              <div>
                <label className="mb-1.5 block text-sm font-medium">Owner access key</label>
                <input type="password" name="secret" className="input" autoFocus required />
              </div>
            )}
            {get("login_error") && <p role="alert" className="text-sm text-rose-600">{get("login_error")}</p>}
            <div className="flex gap-3">
              <button name="decision" value="deny" formNoValidate className="btn-ghost flex-1">Deny</button>
              <button name="decision" value="approve" className="btn-primary flex-1">Approve</button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
