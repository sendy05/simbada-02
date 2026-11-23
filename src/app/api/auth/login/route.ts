import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  createSessionToken,
  SESSION_COOKIE,
  verifyPassword,
  type SessionUser,
} from "@/lib/auth";

interface AdminRow {
  id: string;
  username: string;
  password: string;
  nm_pengguna: string;
  level: string;
  id_grup: string;
  kd_unit: string;
  kd_sub: string;
  kd_upb: string;
  ket: string;
  status: number;
  kunci: number;
  nm_grup: string | null;
  kd_skpd: string | null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    const tahun = String(body.tahun || "2026").trim();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi" },
        { status: 400 }
      );
    }

    const { rows } = await query<AdminRow>(
      `SELECT a.id, a.username, a.password, a.nm_pengguna, a.level, a.id_grup,
              a.kd_unit, a.kd_sub, a.kd_upb, a.ket, a.status, a.kunci,
              g.nm_grup,
              COALESCE(
                (SELECT u.kd_skpd FROM ms_unit u WHERE u.kd_unit = a.kd_unit LIMIT 1),
                (SELECT up.kd_skpd FROM ms_upb up WHERE up.kd_upb = a.kd_upb LIMIT 1),
                ''
              ) AS kd_skpd
       FROM admin a
       LEFT JOIN admin_grup g ON g.id_grup = a.id_grup
       WHERE LOWER(a.username) = LOWER($1)
       ORDER BY a.status DESC, a.id DESC`,
      [username]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Username atau password tidak sesuai" },
        { status: 401 }
      );
    }

    // Check matching active account first (handles legacy duplicate usernames like `admin`)
    let matched: AdminRow | null = null;
    for (const row of rows) {
      const ok = await verifyPassword(password, row.password);
      if (ok) {
        matched = row;
        if (Number(row.status) === 1) break;
      }
    }

    if (!matched) {
      return NextResponse.json(
        { error: "Username atau password tidak sesuai" },
        { status: 401 }
      );
    }

    if (Number(matched.status) !== 1) {
      return NextResponse.json(
        { error: "Akun Anda berstatus non-aktif. Hubungi Bidang Aset BPKPAD." },
        { status: 403 }
      );
    }

    if (Number(matched.kunci) === 1) {
      return NextResponse.json(
        { error: "Akun Anda sedang terkunci. Hubungi Administrator." },
        { status: 403 }
      );
    }

    const sessionUser: SessionUser = {
      id: Number(matched.id),
      username: matched.username,
      nm_pengguna: matched.nm_pengguna || matched.username,
      level: String(matched.level || "4").trim(),
      id_grup: String(matched.id_grup || "10").trim(),
      nm_grup: matched.nm_grup || "Pengguna",
      kd_unit: (matched.kd_unit || "").trim(),
      kd_sub: (matched.kd_sub || "").trim(),
      kd_upb: (matched.kd_upb || "").trim(),
      kd_skpd: (matched.kd_skpd || "").trim(),
      ket: (matched.ket || "").trim(),
      tahun,
    };

    const token = await createSessionToken(sessionUser);
    const res = NextResponse.json({ ok: true, user: sessionUser });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat proses login" },
      { status: 500 }
    );
  }
}
