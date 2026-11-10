/** Accepts only same-site absolute paths for post-login redirects (blocks open redirects like //evil.com or https://…). */
export function safeNext(n: string | undefined): string | undefined {
  return n && /^\/(?![/\\])/.test(n) && n.length < 2000 ? n : undefined;
}
