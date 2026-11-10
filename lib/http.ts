import { NextResponse } from "next/server";
import { PollError } from "./supabase";

export function errorResponse(e: unknown) {
  if (e instanceof PollError) {
    const status = { not_found: 404, invalid: 400, conflict: 409, db: 500, config: 500 }[e.code];
    return NextResponse.json({ error: e.message }, { status });
  }
  console.error(e);
  return NextResponse.json({ error: "Unexpected server error" }, { status: 500 });
}
