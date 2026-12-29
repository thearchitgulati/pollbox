import { NextResponse } from "next/server";
import { currentUser, deleteUser, SESSION_COOKIE, verifyLogin } from "@/lib/auth";
import { errorResponse, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";

/** Permanently deletes the signed-in account. The password is required again. */
export async function DELETE(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!rateLimit(`delete-account:${user.id}`, 5, 60_000)) return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  try {
    const { password } = await readJson(req);
    // 403, not 401: a wrong password here must not look like an expired session.
    if (typeof password !== "string" || !(await verifyLogin(user.email, password))) return NextResponse.json({ error: "Incorrect password" }, { status: 403 });
    await deleteUser(user.id);
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
