import { NextResponse } from "next/server";
import { PollError } from "./supabase";

/** The request's JSON object, or a 400-class PollError for anything else. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new PollError("invalid", "Request body must be a JSON object");
  return body as Record<string, unknown>;
}

export function errorResponse(e: unknown) {
  if (e instanceof PollError) {
    const status = { not_found: 404, invalid: 400, conflict: 409, db: 500, config: 500 }[e.code];
    return NextResponse.json({ error: e.message }, { status });
  }
  console.error(e);
  return NextResponse.json({ error: "Unexpected server error" }, { status: 500 });
}
