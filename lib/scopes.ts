/** Permission scopes shared by API keys and OAuth grants. Client-safe (no server imports). */
export const FULL_SCOPE = "polls"; // grants every feature, including any added later

export const GRANULAR_SCOPES = [
  { id: "polls:read", label: "Read polls & results", tools: "get_poll, get_poll_results" },
  { id: "polls:write", label: "Create & edit polls", tools: "create_poll, update_poll" },
  { id: "polls:publish", label: "Publish polls", tools: "publish_poll" },
  { id: "polls:close", label: "Close polls", tools: "close_poll" },
] as const;

export const ALL_SCOPES: string[] = [FULL_SCOPE, ...GRANULAR_SCOPES.map((s) => s.id)];

/** Keeps only known scopes. Full access subsumes the granular ones. Returns [] if nothing valid. */
export function normalizeScopes(input: unknown): string[] {
  const raw = Array.isArray(input) ? input : typeof input === "string" ? input.split(/[\s,]+/) : [];
  const known = [...new Set(raw.filter((s): s is string => typeof s === "string" && ALL_SCOPES.includes(s)))];
  return known.includes(FULL_SCOPE) ? [FULL_SCOPE] : known;
}

export const hasScope = (granted: string[], needed: string) => granted.includes(FULL_SCOPE) || granted.includes(needed);
