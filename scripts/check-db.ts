import "./env";
import { db } from "../lib/supabase";

(async () => {
  for (const t of ["polls", "poll_options", "ballots", "vote_choices", "app_users", "sessions", "api_keys", "events"]) {
    const { error, count } = await db().from(t).select("*", { count: "exact", head: true });
    console.log(error ? `✗ ${t}: ${error.message}` : `✓ ${t} (${count} rows)`);
    if (error) process.exitCode = 1;
  }
})();
