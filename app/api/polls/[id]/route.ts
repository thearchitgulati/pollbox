import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { closePoll, deletePoll, publishPoll, updatePoll } from "@/lib/polls";
import { errorResponse, readJson } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH body: poll fields to update, plus optional `action: "publish" | "close"`. */
export async function PATCH(req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const { action, ...fields } = await readJson(req);
    // Check the action first, so a rejected request changes nothing.
    if (action !== undefined && action !== "publish" && action !== "close") return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    let poll;
    if (Object.keys(fields).length) poll = await updatePoll(id, fields, user.id);
    if (action === "publish") poll = await publishPoll(id, user.id);
    else if (action === "close") poll = await closePoll(id, user.id);
    if (!poll) return NextResponse.json({ error: "Nothing to do" }, { status: 400 });
    return NextResponse.json({ poll });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await deletePoll((await params).id, user.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
