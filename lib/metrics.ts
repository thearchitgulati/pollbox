import { db, PollError } from "./supabase";
import { summarize, type MetricRows } from "./metrics-summary";

/** Every row of a table. Supabase returns at most 1,000 per request. `null` if the table or column is missing. */
async function all<T>(table: string, columns: string, order: string): Promise<T[] | null> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from(table).select(columns).order(order).range(from, from + 999);
    if (error) {
      if (["42P01", "42703", "PGRST205"].includes(error.code)) return null;
      throw new PollError("db", `Database error: ${error.message}`);
    }
    out.push(...(data as T[]));
    if (data.length < 1000) return out;
  }
}

export async function getMetrics() {
  const [users, polls, ballots, opens, connections] = await Promise.all([
    all<MetricRows["users"][number]>("app_users", "id, email, created_at", "id"),
    all<MetricRows["polls"][number]>("polls", "*", "id"), // "*" so it works before the source column exists
    all<{ poll_id: string }>("ballots", "poll_id", "id"),
    all<{ poll_id: string }>("events", "poll_id", "id"),
    all<MetricRows["connections"][number]>("oauth_used_codes", "user_id, client_name", "jti"),
  ]);
  return summarize({ users: users ?? [], polls: polls ?? [], ballots: ballots ?? [], opens, connections: connections ?? [] });
}
