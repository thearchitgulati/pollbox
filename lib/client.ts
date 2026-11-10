/**
 * fetch wrapper for the dashboard. Handles the two failures every button would otherwise get wrong:
 *  - signed out (401, e.g. the session expired in another tab): sends the user to sign in, then back here
 *  - network failure: returns a readable error instead of throwing, so busy spinners always stop
 */
export async function api(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: any }> {
  try {
    const res = await fetch(url, init);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && typeof window !== "undefined") {
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return { ok: false, status: 401, data: { error: "Your session expired. Redirecting to sign in…" } };
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "Network error. Check your connection and try again." } };
  }
}
