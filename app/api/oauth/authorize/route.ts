import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { normalizeScopes } from "@/lib/scopes";
import { CODE_TTL_S, now, parseAuthRequest, sign } from "@/lib/oauth";
import { randomUUID } from "node:crypto";

const FIELDS = ["response_type", "client_id", "redirect_uri", "state", "code_challenge", "code_challenge_method", "resource", "scope"];

/** Handles the consent form. Requires a signed-in user; the user chooses the granted scopes. Never trusts anything unsigned. */
export async function POST(req: Request) {
  const form = await req.formData();
  const get = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string) : undefined);
  const parsed = parseAuthRequest(get);
  const self = new URL(req.url).origin;
  if (!parsed.ok) return NextResponse.redirect(`${self}/oauth/authorize?error_text=${encodeURIComponent(parsed.error)}`, 303);
  const r = parsed.req;

  const back = (err: string) => {
    const q = new URLSearchParams();
    for (const f of FIELDS) { const v = get(f); if (v) q.set(f, v); }
    q.set("login_error", err);
    return NextResponse.redirect(`${self}/oauth/authorize?${q}`, 303);
  };
  const redirectToClient = (params: Record<string, string>) => {
    const u = new URL(r.redirect_uri);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    if (r.state) u.searchParams.set("state", r.state);
    return NextResponse.redirect(u.toString(), 303);
  };

  if (get("decision") === "deny") return redirectToClient({ error: "access_denied" });

  const user = await currentUser();
  if (!user) return back("Your session expired. Sign in again.");
  const scope = normalizeScopes(get("granted_scope")).join(" ");
  if (!scope) return back("Choose at least one permission to grant.");

  const code = sign({ typ: "code", uid: user.id, jti: randomUUID(), client_id: r.client_id, redirect_uri: r.redirect_uri, code_challenge: r.code_challenge, scope, resource: r.resource, exp: now() + CODE_TTL_S });
  return redirectToClient({ code });
}
