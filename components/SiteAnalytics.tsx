"use client";
import { Analytics } from "@vercel/analytics/next";

/** Poll links contain the question and dashboard URLs contain ids, so neither leaves the site. */
function redact(url: string) {
  const u = new URL(url);
  u.search = "";
  u.hash = "";
  u.pathname = u.pathname.replace(/^\/p\/[^/]+/, "/p/[poll]").replace(/^\/dashboard\/polls\/(?!new)[^/]+/, "/dashboard/polls/[id]");
  return u.toString();
}

/** Cookieless visitor counts. Only reports when deployed on Vercel with Web Analytics switched on. */
export const SiteAnalytics = () => <Analytics beforeSend={(e) => ({ ...e, url: redact(e.url) })} />;
