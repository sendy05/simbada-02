import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getSession,
  SESSION_COOKIE,
} from "@/lib/auth";
import { getAuthorizedMenuForGroup, getRoleCapability } from "@/lib/rbac";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [menu, capability] = await Promise.all([
    getAuthorizedMenuForGroup(session.id_grup),
    Promise.resolve(getRoleCapability(session.id_grup)),
  ]);
  return NextResponse.json({ user: session, menu, capability });
}

/** Allow switching active Tahun Anggaran in session */
export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const tahun = String(body.tahun || session.tahun).trim();
  const updated = { ...session, tahun };
  const token = await createSessionToken(updated);
  const res = NextResponse.json({ ok: true, user: updated });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}
