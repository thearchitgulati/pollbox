import { db } from "./supabase";

/* Usage tracking must never break the action it measures (including before migration 0008 has run). */

export async function trackLinkOpen(pollId: string) {
  const { error } = await db().from("events").insert({ name: "link_opened", poll_id: pollId });
  if (error) console.warn("tracking:", error.message);
}

export async function setPollSource(pollId: string, source: "dashboard" | "assistant") {
  const { error } = await db().from("polls").update({ source }).eq("id", pollId);
  if (error) console.warn("tracking:", error.message);
}

/** Link-preview fetchers and crawlers, which are not people opening the poll. */
export const isBot = (userAgent: string) => !userAgent || /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|discord|telegram|curl|wget|headless/i.test(userAgent);
