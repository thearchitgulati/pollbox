import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { sha256hex } from "./auth";
import { db, PollError } from "./supabase";
import { normalizeScopes } from "./scopes";

const KEY_PREFIX = "pb_";
const TOUCH_INTERVAL_MS = 60_000; // "last used" is written at most once a minute per key

/** AES-256-GCM key derived from POLLBOX_OAUTH_SECRET. Rotating that secret makes stored keys unrevealable (regenerate them). */
function encKey(): Buffer {
  const s = process.env.POLLBOX_OAUTH_SECRET;
  if (!s || s.length < 16) throw new PollError("config", "POLLBOX_OAUTH_SECRET is not configured");
  return Buffer.from(hkdfSync("sha256", s, "pollbox", "api-key-encryption", 32));
}

function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", encKey(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString("base64url")).join(".");
}

function decrypt(stored: string): string {
  const [iv, tag, ct] = stored.split(".").map((p) => Buffer.from(p, "base64url"));
  const d = createDecipheriv("aes-256-gcm", encKey(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString("utf8");
}

export type KeyInfo = { id: string; prefix: string; scopes: string[]; created_at: string; last_used_at: string | null };

export async function getActiveKeyInfo(userId: string): Promise<KeyInfo | null> {
  const { data, error } = await db().from("api_keys").select("id, key_prefix, scopes, created_at, last_used_at").eq("user_id", userId).is("revoked_at", null).maybeSingle();
  if (error) throw new PollError("db", `Database error: ${error.message}`);
  return data ? { id: data.id, prefix: data.key_prefix, scopes: data.scopes, created_at: data.created_at, last_used_at: data.last_used_at } : null;
}

/** Creates a key, atomically revoking the previous key and any OAuth tokens issued before now. */
export async function generateKey(userId: string, scopesInput: unknown): Promise<KeyInfo> {
  const scopes = normalizeScopes(scopesInput);
  if (!scopes.length) throw new PollError("invalid", "Pick at least one permission");
  const key = KEY_PREFIX + randomBytes(32).toString("base64url");
  const { error } = await db().rpc("rotate_api_key", { p_user_id: userId, p_key_hash: sha256hex(key), p_key_encrypted: encrypt(key), p_key_prefix: key.slice(0, 7), p_scopes: scopes });
  if (error) throw new PollError("db", `Database error: ${error.message}`);
  return (await getActiveKeyInfo(userId))!;
}

export async function revealKey(userId: string): Promise<string | null> {
  const { data, error } = await db().from("api_keys").select("key_encrypted").eq("user_id", userId).is("revoked_at", null).maybeSingle();
  if (error) throw new PollError("db", `Database error: ${error.message}`);
  if (!data) return null;
  try {
    return decrypt(data.key_encrypted);
  } catch {
    throw new PollError("conflict", "This key can no longer be revealed. Regenerate it.");
  }
}

export type AiAuth = { userId: string; scopes: string[] };

/** Records AI activity on the user's active key (throttled). */
export async function touchLastUsed(userId: string, keyId?: string) {
  const cutoff = new Date(Date.now() - TOUCH_INTERVAL_MS).toISOString();
  let q = db().from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("user_id", userId).is("revoked_at", null).or(`last_used_at.is.null,last_used_at.lt.${cutoff}`);
  if (keyId) q = q.eq("id", keyId);
  await q;
}

/** Authenticates a `pb_…` API key presented as a bearer token. */
export async function authenticateKey(token: string): Promise<AiAuth | null> {
  if (!token.startsWith(KEY_PREFIX)) return null;
  const { data } = await db().from("api_keys").select("id, user_id, scopes").eq("key_hash", sha256hex(token)).is("revoked_at", null).maybeSingle();
  if (!data) return null;
  await touchLastUsed(data.user_id, data.id).catch(() => {});
  return { userId: data.user_id, scopes: data.scopes };
}
