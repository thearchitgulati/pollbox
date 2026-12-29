/* The launch metrics, computed from rows. Pure, so it can be checked without a database. */

export type MetricRows = {
  users: { id: string; email: string; created_at: string }[];
  polls: { id: string; owner_id: string | null; title: string; status: string; is_demo: boolean; source?: string | null; created_at: string; published_at: string | null }[];
  ballots: { poll_id: string }[];
  /** null when the events table doesn't exist yet. */
  opens: { poll_id: string }[] | null;
  connections: { user_id: string | null; client_name: string }[];
};

const DAY = 86_400_000;
export const RESPONSES_FOR_SUCCESS = 3;
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : null);
const countBy = (rows: { poll_id: string }[]) => rows.reduce((m, r) => m.set(r.poll_id, (m.get(r.poll_id) ?? 0) + 1), new Map<string, number>());

/** Monday (UTC) of the week a time falls in, as YYYY-MM-DD. */
export function weekOf(iso: string | number) {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Demo polls and @example.com (demo and test) accounts are left out of everything. */
export function summarize(rows: MetricRows, now = Date.now()) {
  const users = rows.users.filter((u) => !u.email.endsWith("@example.com"));
  const ids = new Set(users.map((u) => u.id));
  const polls = rows.polls.filter((p) => !p.is_demo && p.owner_id && ids.has(p.owner_id));
  const published = polls.filter((p) => p.published_at);
  const responses = countBy(rows.ballots);
  const successful = published.filter((p) => (responses.get(p.id) ?? 0) >= RESPONSES_FOR_SUCCESS);
  const t = (s: string) => new Date(s).getTime();

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const week = weekOf(now - i * 7 * DAY);
    return {
      week,
      signups: users.filter((u) => weekOf(u.created_at) === week).length,
      published: published.filter((p) => weekOf(p.published_at!) === week).length,
      successful: successful.filter((p) => weekOf(p.published_at!) === week).length,
    };
  });

  // Only accounts old enough to have had the full window, so recent signups don't drag the rate down.
  const eligible = users.filter((u) => now - t(u.created_at) >= DAY);
  const activated = eligible.filter((u) => published.some((p) => p.owner_id === u.id && t(p.published_at!) - t(u.created_at) <= DAY));

  const byOwner = new Map<string, number[]>();
  for (const p of polls) byOwner.set(p.owner_id!, [...(byOwner.get(p.owner_id!) ?? []), t(p.created_at)]);
  const creators = [...byOwner.values()].map((v) => v.sort((a, b) => a - b)).filter((v) => now - v[0] >= 30 * DAY);
  const repeat = creators.filter((v) => v.length > 1 && v[1] - v[0] <= 30 * DAY);

  const tracked = polls.filter((p) => p.source);
  const opens = rows.opens && countBy(rows.opens);
  const apps = new Map<string, Set<string>>();
  for (const c of rows.connections) if (c.user_id && ids.has(c.user_id)) apps.set(c.client_name, (apps.get(c.client_name) ?? new Set()).add(c.user_id));

  return {
    accounts: users.length,
    polls: polls.length,
    publishedPolls: published.length,
    weeks,
    activation: { pct: pct(activated.length, eligible.length), n: activated.length, of: eligible.length },
    success: { pct: pct(successful.length, published.length), n: successful.length, of: published.length },
    repeat: { pct: pct(repeat.length, creators.length), n: repeat.length, of: creators.length },
    assistant: { pct: pct(tracked.filter((p) => p.source === "assistant").length, tracked.length), n: tracked.filter((p) => p.source === "assistant").length, of: tracked.length },
    opens: opens && published.map((p) => ({ id: p.id, title: p.title, opens: opens.get(p.id) ?? 0, responses: responses.get(p.id) ?? 0 })).filter((p) => p.opens > 0).sort((a, b) => b.opens - a.opens).slice(0, 20),
    connections: [...apps].map(([app, u]) => ({ app, users: u.size })).sort((a, b) => b.users - a.users),
  };
}
