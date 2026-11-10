import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const OWNER_COOKIE = "pollbox_owner";

const sha = (s: string) => createHash("sha256").update(s).digest();

export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(sha(a), sha(b));
}

/** Cookie value derived from the secret; the raw secret is never stored in the browser. */
function ownerCookieValue(): string | null {
  const secret = process.env.POLLBOX_OWNER_SECRET;
  if (!secret) return null;
  return createHash("sha256").update(`pollbox-owner:${secret}`).digest("hex");
}

export function checkOwnerSecret(input: string): string | null {
  const secret = process.env.POLLBOX_OWNER_SECRET;
  if (!secret || !safeEqual(input, secret)) return null;
  return ownerCookieValue();
}

export async function isOwner(): Promise<boolean> {
  const expected = ownerCookieValue();
  if (!expected) return false;
  const got = (await cookies()).get(OWNER_COOKIE)?.value;
  return !!got && safeEqual(got, expected);
}
