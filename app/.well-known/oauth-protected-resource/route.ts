import { json, preflight, protectedResourceMetadata } from "@/lib/oauth";

export const dynamic = "force-dynamic";
export const GET = () => json(protectedResourceMetadata(), 200, { "cache-control": "public, max-age=300" });
export const OPTIONS = preflight;
