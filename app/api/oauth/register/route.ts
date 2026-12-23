import { ALL_SCOPES } from "@/lib/scopes";
import { clientIp, json, now, preflight, sign, validRedirectUri } from "@/lib/oauth";
import { rateLimit } from "@/lib/ratelimit";

export const OPTIONS = preflight;

/** RFC 7591 dynamic client registration. Stateless: the client_id is a signed token embedding the redirect URIs. */
export async function POST(req: Request) {
  if (!rateLimit(`register:${clientIp(req)}`, 300, 60_000)) return json({ error: "temporarily_unavailable", error_description: "Too many registrations" }, 429);
  const body = await req.json().catch(() => null);
  const uris = body?.redirect_uris;
  if (!Array.isArray(uris) || uris.length === 0 || uris.length > 10) return json({ error: "invalid_redirect_uri", error_description: "redirect_uris must be a non-empty array" }, 400);
  if (!uris.every(validRedirectUri)) return json({ error: "invalid_redirect_uri", error_description: "Unsupported redirect URI" }, 400);
  const name = (typeof body.client_name === "string" && body.client_name.trim() ? body.client_name.trim() : "MCP client").slice(0, 100);
  const iat = now();
  return json({
    client_id: sign({ typ: "client", redirect_uris: uris, name, iat }),
    client_id_issued_at: iat,
    client_name: name,
    redirect_uris: uris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
    scope: ALL_SCOPES.join(" "),
  }, 201);
}
