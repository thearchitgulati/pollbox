import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { appUrl } from "./polls";
import { PollError, db } from "./supabase";
import { ALL_SCOPES, FULL_SCOPE, normalizeScopes } from "./scopes";
import { touchLastUsed, type AiAuth } from "./apikeys";

export const ACCESS_TTL_S = 60 * 60;
export const REFRESH_TTL_S = 60 * 60 * 24 * 30;
export const CODE_TTL_S = 60 * 10;

export const issuer = () => appUrl();
export const mcpResource = () => `${appUrl()}/api/mcp`;
export const resourceMetadataUrl = () => `${appUrl()}/.well-known/oauth-protected-resource/api/mcp`;

function key(): string {
  const s = process.env.POLLBOX_OAUTH_SECRET;
  if (!s || s.length < 16) throw new PollError("config", "POLLBOX_OAUTH_SECRET is not configured");
  return s;
}

/** Stateless signed token: base64url(payload).base64url(HMAC-SHA256). `typ` is inside the signed payload. */
export function sign(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${createHmac("sha256", key()).update(body).digest("base64url")}`;
}

export function verify<T extends { typ: string; exp?: number }>(token: string, typ: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const expected = createHmac("sha256", key()).update(parts[0]).digest();
  const got = Buffer.from(parts[1], "base64url");
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(parts[0], "base64url").toString()) as T;
    if (p.typ !== typ) return null;
    if (p.exp !== undefined && p.exp * 1000 < Date.now()) return null;
    return p;
  } catch {
    return null;
  }
}

export const now = () => Math.floor(Date.now() / 1000);

export type ClientToken = { typ: "client"; redirect_uris: string[]; name: string; iat: number };

/** https, loopback http, or a non-dangerous custom scheme (native apps). No fragments. */
export function validRedirectUri(u: unknown): u is string {
  if (typeof u !== "string" || u.length > 500) return false;
  let url: URL;
  try {
    url = new URL(u);
  } catch {
    return false;
  }
  if (url.hash) return false;
  if (["javascript:", "data:", "vbscript:", "file:", "blob:", "about:"].includes(url.protocol)) return false;
  if (url.protocol === "http:") return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return true;
}

const LOOPBACK = ["localhost", "127.0.0.1", "[::1]"];

/** Exact match, except that a loopback redirect may use any port (RFC 8252 §7.3): desktop apps pick one at run time. */
export function redirectAllowed(registered: string[], uri: string): boolean {
  if (registered.includes(uri)) return true;
  if (!validRedirectUri(uri)) return false;
  const portless = (u: string) => {
    const url = new URL(u);
    if (url.protocol !== "http:" || !LOOPBACK.includes(url.hostname)) return null;
    url.port = "";
    return url.toString();
  };
  const wanted = portless(uri);
  return wanted !== null && registered.some((r) => portless(r) === wanted);
}

export type AuthRequest = {
  client_id: string;
  client_name: string;
  redirect_uri: string;
  state?: string;
  code_challenge: string;
  resource?: string;
  scope: string;
};

const sameResource = (a: string, b: string) => a.replace(/\/$/, "") === b.replace(/\/$/, "");

export function checkResource(resource: string | undefined): boolean {
  return !resource || sameResource(resource, mcpResource());
}

export function parseAuthRequest(get: (k: string) => string | undefined): { ok: true; req: AuthRequest } | { ok: false; error: string } {
  if (get("response_type") !== "code") return { ok: false, error: "Unsupported response_type (must be \"code\")." };
  const client_id = get("client_id") ?? "";
  const client = verify<ClientToken>(client_id, "client");
  if (!client) return { ok: false, error: "Unknown client. Re-add the connector so it registers again." };
  const redirect_uri = get("redirect_uri") ?? "";
  if (!redirectAllowed(client.redirect_uris, redirect_uri)) return { ok: false, error: "redirect_uri doesn't match the client's registration." };
  const code_challenge = get("code_challenge") ?? "";
  if (get("code_challenge_method") !== "S256" || !/^[A-Za-z0-9_-]{43}$/.test(code_challenge)) return { ok: false, error: "PKCE with code_challenge_method=S256 is required." };
  const resource = get("resource") || undefined;
  if (!checkResource(resource)) return { ok: false, error: "Unknown resource." };
  return { ok: true, req: { client_id, client_name: client.name, redirect_uri, state: get("state") || undefined, code_challenge, resource, scope: normalizeScopes(get("scope")).join(" ") || FULL_SCOPE } };
}

export const pkceMatches = (verifier: string, challenge: string) => {
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return false;
  const a = Buffer.from(createHash("sha256").update(verifier).digest("base64url"));
  const b = Buffer.from(challenge);
  return a.length === b.length && timingSafeEqual(a, b);
};

export const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, authorization, mcp-protocol-version",
};

export function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...CORS, ...extra } });
}

export const preflight = () => new Response(null, { status: 204, headers: CORS });

export const protectedResourceMetadata = () => ({
  resource: mcpResource(),
  authorization_servers: [issuer()],
  bearer_methods_supported: ["header"],
  scopes_supported: ALL_SCOPES,
  resource_name: "PollBox",
});

export const authServerMetadata = () => ({
  issuer: issuer(),
  authorization_endpoint: `${issuer()}/oauth/authorize`,
  token_endpoint: `${issuer()}/api/oauth/token`,
  registration_endpoint: `${issuer()}/api/oauth/register`,
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none"],
  scopes_supported: ALL_SCOPES,
});

export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

/** Resolves a valid, unexpired OAuth access token to its user and granted scopes, or null (also null once the user regenerated their key). */
export async function authenticateAccessToken(token: string): Promise<AiAuth | null> {
  try {
    const p = verify<{ typ: "at"; uid?: string; aud?: string; scope?: string; iat?: number; exp: number }>(token, "at");
    if (!p || !p.uid || (p.aud && !sameResource(p.aud, mcpResource()))) return null;
    const scopes = normalizeScopes(p.scope);
    if (!scopes.length || !(await userStillAllowed(p.uid, p.iat))) return null;
    await touchLastUsed(p.uid).catch(() => {});
    return { userId: p.uid, scopes };
  } catch {
    return null;
  }
}

/** False if the user no longer exists or regenerated their key after this token was issued. */
export async function userStillAllowed(userId: string, iat: number | undefined): Promise<boolean> {
  const { data } = await db().from("app_users").select("ai_revoked_before").eq("id", userId).maybeSingle();
  if (!data) return false;
  if (data.ai_revoked_before && (iat ?? 0) < Math.floor(new Date(data.ai_revoked_before).getTime() / 1000)) return false;
  return true;
}
