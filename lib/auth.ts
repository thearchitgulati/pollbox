import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db, PollError } from "./supabase";

export const SESSION_COOKIE = "pollbox_session";
export const SESSION_TTL_S = 60 * 60 * 24 * 7;

const sha = (s: string) => createHash("sha256").update(s).digest();
export const sha256hex = (s: string) => createHash("sha256").update(s).digest("hex");

export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha(a), sha(b));
}

// ---- passwords (scrypt, per-user random salt) ----
const scryptAsync = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((res, rej) => scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${(await scryptAsync(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, saltHex, hashHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const got = await scryptAsync(password, Buffer.from(saltHex, "hex"));
  return got.length === expected.length && timingSafeEqual(got, expected);
}

// ---- users ----
export type User = { id: string; email: string };

export async function createUser(email: string, password: string): Promise<User> {
  const password_hash = await hashPassword(password);
  const { data, error } = await db().from("app_users").insert({ email, password_hash }).select("id, email").single();
  if (error) {
    if (error.code === "23505") throw new PollError("conflict", "An account with this email already exists");
    throw new PollError("db", `Database error: ${error.message}`);
  }
  // Polls created before accounts existed belong to the first person who signs up.
  const { count } = await db().from("app_users").select("id", { count: "exact", head: true });
  if (count === 1) await db().from("polls").update({ owner_id: data.id }).is("owner_id", null);
  return data;
}

export async function verifyLogin(email: string, password: string): Promise<User | null> {
  const { data } = await db().from("app_users").select("id, email, password_hash").eq("email", email).maybeSingle();
  // Always run a hash comparison so unknown emails take about as long as wrong passwords.
  const ok = await verifyPassword(password, data?.password_hash ?? "scrypt$00$00");
  return data && ok ? { id: data.id, email: data.email } : null;
}

/** Permanently removes the account; sessions, keys, polls, responses and OAuth records cascade. */
export async function deleteUser(id: string) {
  const { error } = await db().from("app_users").delete().eq("id", id);
  if (error) throw new PollError("db", `Database error: ${error.message}`);
}

// ---- sessions ----
/** Creates a session row and returns the raw cookie value (only its hash is stored). */
export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const { error } = await db().from("sessions").insert({ user_id: userId, token_hash: sha256hex(token), expires_at: new Date(Date.now() + SESSION_TTL_S * 1000).toISOString() });
  if (error) throw new PollError("db", `Database error: ${error.message}`);
  await db().from("sessions").delete().lt("expires_at", new Date().toISOString());
  return token;
}

export const sessionCookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_TTL_S };

export async function destroySession(token: string | undefined) {
  if (token) await db().from("sessions").delete().eq("token_hash", sha256hex(token));
}

/** The signed-in dashboard user, or null. */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { data } = await db().from("sessions").select("expires_at, user:app_users(id, email)").eq("token_hash", sha256hex(token)).maybeSingle();
  const user = data?.user as unknown as User | null | undefined;
  if (!data || !user || new Date(data.expires_at).getTime() < Date.now()) return null;
  return { id: user.id, email: user.email };
}
