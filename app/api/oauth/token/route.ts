import { ACCESS_TTL_S, REFRESH_TTL_S, checkResource, clientIp, json, mcpResource, now, pkceMatches, preflight, sign, userStillAllowed, verify, type ClientToken } from "@/lib/oauth";
import { db } from "@/lib/supabase";
import { rateLimit } from "@/lib/ratelimit";

export const OPTIONS = preflight;

const err = (error: string, description: string, status = 400) => json({ error, error_description: description }, status, { pragma: "no-cache" });

type CodeToken = { typ: "code"; uid: string; jti: string; client_id: string; redirect_uri: string; code_challenge: string; scope: string; resource?: string; exp: number };
type RefreshToken = { typ: "rt"; uid: string; iat: number; client_id: string; scope: string; exp: number };

function issue(uid: string, client_id: string, scope: string) {
  const t = now();
  return json({
    access_token: sign({ typ: "at", uid, client_id, scope, aud: mcpResource(), iat: t, exp: t + ACCESS_TTL_S }),
    token_type: "Bearer",
    expires_in: ACCESS_TTL_S,
    refresh_token: sign({ typ: "rt", uid, client_id, scope, iat: t, exp: t + REFRESH_TTL_S }),
    scope,
  }, 200, { pragma: "no-cache" });
}

export async function POST(req: Request) {
  if (!rateLimit(`token:${clientIp(req)}`, 600, 60_000)) return err("temporarily_unavailable", "Too many requests", 429);
  const ct = req.headers.get("content-type") ?? "";
  let p: Record<string, string> = {};
  try {
    if (ct.includes("application/json")) p = await req.json();
    else for (const [k, v] of await req.formData()) if (typeof v === "string") p[k] = v;
  } catch {
    return err("invalid_request", "Unreadable request body");
  }

  const client = verify<ClientToken>(p.client_id ?? "", "client");
  if (!client) return err("invalid_client", "Unknown client", 401);
  if (!checkResource(p.resource)) return err("invalid_target", "Unknown resource");

  if (p.grant_type === "authorization_code") {
    const code = verify<CodeToken>(p.code ?? "", "code");
    if (!code || code.client_id !== p.client_id) return err("invalid_grant", "Invalid or expired code");
    if (code.redirect_uri !== p.redirect_uri) return err("invalid_grant", "redirect_uri mismatch");
    if (!pkceMatches(p.code_verifier ?? "", code.code_challenge)) return err("invalid_grant", "PKCE verification failed");
    // Single use: the jti may only ever be inserted once.
    if (!code.uid) return err("invalid_grant", "Invalid or expired code");
    const { error } = await db().from("oauth_used_codes").insert({ jti: code.jti, expires_at: new Date(code.exp * 1000).toISOString(), user_id: code.uid, client_name: client.name, scope: code.scope });
    if (error) return error.code === "23505" ? err("invalid_grant", "Code already used") : err("server_error", "Could not record code use", 500);
    // Rows double as an audit trail of connections, so only prune ones expired for over 90 days.
    await db().from("oauth_used_codes").delete().lt("expires_at", new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString());
    return issue(code.uid, code.client_id, code.scope);
  }

  if (p.grant_type === "refresh_token") {
    const rt = verify<RefreshToken>(p.refresh_token ?? "", "rt");
    if (!rt || rt.client_id !== p.client_id) return err("invalid_grant", "Invalid or expired refresh token");
    if (!rt.uid || !(await userStillAllowed(rt.uid, rt.iat))) return err("invalid_grant", "Access was revoked. Reconnect the connector.");
    return issue(rt.uid, rt.client_id, rt.scope);
  }

  return err("unsupported_grant_type", "Use authorization_code or refresh_token");
}
