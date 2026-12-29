import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { createPoll, publishPoll } from "@/lib/polls";
import { errorResponse, readJson } from "@/lib/http";
import { setPollSource } from "@/lib/events";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { publish, ...input } = await readJson(req);
    let poll = await createPoll(input, user.id);
    await setPollSource(poll.id, "dashboard");
    if (publish) poll = await publishPoll(poll.id, user.id);
    return NextResponse.json({ poll }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
