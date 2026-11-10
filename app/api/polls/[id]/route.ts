import { NextResponse } from "next/server";
import { isOwner } from "@/lib/auth";
import { closePoll, publishPoll, updatePoll } from "@/lib/polls";
import { errorResponse } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH body: poll fields to update, plus optional `action: "publish" | "close"`. */
export async function PATCH(req: Request, { params }: Ctx) {
  if (!(await isOwner())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const { action, ...fields } = await req.json();
    let poll;
    if (Object.keys(fields).length) poll = await updatePoll(id, fields);
    if (action === "publish") poll = await publishPoll(id);
    else if (action === "close") poll = await closePoll(id);
    else if (action !== undefined) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    if (!poll) return NextResponse.json({ error: "Nothing to do" }, { status: 400 });
    return NextResponse.json({ poll });
  } catch (e) {
    return errorResponse(e);
  }
}
