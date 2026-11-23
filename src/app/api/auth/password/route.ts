import { NextRequest, NextResponse } from "next/server";
import { getSession, hashPassword, verifyPassword } from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const oldPassword = String(body.old_password || "");
    const newPassword = String(body.new_password || "");
    if (!oldPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password lama wajib diisi dan password baru minimal 6 karakter" },
        { status: 400 }
      );
    }

    const { rows } = await query<{ password: string }>(
      `SELECT password FROM admin WHERE id = $1 LIMIT 1`,
      [session.id]
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
    }
    const ok = await verifyPassword(oldPassword, rows[0].password);
    if (!ok) {
      return NextResponse.json({ error: "Password lama tidak sesuai" }, { status: 400 });
    }

    const hashed = await hashPassword(newPassword);
    await query(`UPDATE admin SET password = $1 WHERE id = $2`, [hashed, session.id]);
    return NextResponse.json({ ok: true, message: "Password berhasil diperbarui" });
  } catch (error) {
    console.error("Change password error:", error);
    return NextResponse.json({ error: "Gagal memperbarui password" }, { status: 500 });
  }
}
