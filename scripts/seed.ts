import "./env";
import { db } from "../lib/supabase";
import { createPoll, publishPoll } from "../lib/polls";

(async () => {
  const title = "When should we hold our weekly team meeting?";
  const { data: existing } = await db().from("polls").select("id").eq("title", title).eq("is_demo", true).maybeSingle();
  if (existing) return console.log("Demo poll already exists:", existing.id);
  const poll = await createPoll({
    title,
    description: "Help us decide the most convenient day for our weekly team meeting.",
    options: ["Monday", "Tuesday", "Wednesday", "Thursday"],
  }, null); // no owner: claimed by the first account that signs up
  await db().from("polls").update({ is_demo: true }).eq("id", poll.id);
  const published = await publishPoll(poll.id, null);
  console.log("Seeded demo poll:", published.id, `/p/${published.slug}`);
})();
