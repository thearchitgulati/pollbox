import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { deleteResponse } from "@/lib/polls";
import { errorResponse } from "@/lib/http";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; responseId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id, responseId } = await params;
    await deleteResponse(id, responseId, user.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
