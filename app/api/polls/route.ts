import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { createPoll, publishPoll } from "@/lib/polls";
import { errorResponse } from "@/lib/http";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { publish, ...input } = await req.json();
    let poll = await createPoll(input, user.id);
    if (publish) poll = await publishPoll(poll.id, user.id);
    return NextResponse.json({ poll }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
