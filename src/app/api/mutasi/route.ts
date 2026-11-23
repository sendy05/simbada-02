import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope, getRoleCapability } from "@/lib/rbac";

const VALID_KIBS = ["a", "b", "c", "d", "e", "f"] as const;

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "mutasi"; // mutasi | hapus
  const kib = (searchParams.get("kib") || "b").toLowerCase();
  const safeKib = VALID_KIBS.includes(kib as (typeof VALID_KIBS)[number]) ? kib : "b";

  try {
    if (mode === "hapus") {
      const table = `tbl_hapus_${safeKib}_head`;
      const params: unknown[] = [];
      const where: string[] = [];
      const scope = buildUpbScope(session, "h.kd_upb", params);
      if (scope) where.push(scope);
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

      const { rows } = await query(
        `SELECT h.no_hapus, h.tgl_hapus, h.tgl_usulan, h.kd_upb,
                COALESCE(u.nm_upb, h.kd_upb) AS nm_upb, h.status, h.keterangan
         FROM ${table} h
         LEFT JOIN ms_upb u ON u.kd_upb = h.kd_upb
         ${wSql}
         ORDER BY COALESCE(h.tgl_hapus, h.tgl_usulan) DESC NULLS LAST, h.no_hapus DESC
         LIMIT 200`,
        params
      );
      return NextResponse.json({ kib: safeKib, mode, rows });
    }

    const table = `tbl_mutasi_${safeKib}_head`;
    const params: unknown[] = [];
    const where: string[] = [];
    const scope = buildUpbScope(session, "m.kd_upb_lama", params);
    if (scope) where.push(scope);
    const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT m.no_mutasi, m.tgl_mutasi, m.kd_upb_lama,
              COALESCE(u1.nm_upb, m.kd_upb_lama) AS nm_upb_lama,
              m.kd_upb_baru,
              COALESCE(NULLIF(TRIM(m.nm_upb_baru), ''), u2.nm_upb, m.kd_upb_baru) AS nm_upb_baru,
              m.status, m.keterangan
       FROM ${table} m
       LEFT JOIN ms_upb u1 ON u1.kd_upb = m.kd_upb_lama
       LEFT JOIN ms_upb u2 ON u2.kd_upb = m.kd_upb_baru
       ${wSql}
       ORDER BY m.tgl_mutasi DESC NULLS LAST, m.no_mutasi DESC
       LIMIT 200`,
      params
    );
    return NextResponse.json({ kib: safeKib, mode, rows });
  } catch (error) {
    console.error("GET mutasi/hapus error:", error);
    return NextResponse.json({ error: "Gagal mengambil data mutasi/penghapusan" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canProposeMutasiHapus) {
    return NextResponse.json({ error: "Tidak memiliki izin membuat usulan" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const mode = body.mode === "hapus" ? "hapus" : "mutasi";
    const kib = String(body.kib || "b").toLowerCase();
    const safeKib = VALID_KIBS.includes(kib as (typeof VALID_KIBS)[number]) ? kib : "b";

    if (mode === "hapus") {
      const noHapus = String(body.no_hapus || "").trim();
      const kdUpb = String(body.kd_upb || session.kd_upb || "").trim();
      if (!noHapus || !kdUpb) {
        return NextResponse.json({ error: "Nomor SK/Usulan dan UPB wajib diisi" }, { status: 400 });
      }
      await query(
        `INSERT INTO tbl_hapus_${safeKib}_head (no_hapus, tgl_hapus, tgl_usulan, kd_upb, status, keterangan)
         VALUES ($1, $2, $3, $4, 0, $5)`,
        [
          noHapus,
          body.tgl_hapus || null,
          body.tgl_usulan || new Date().toISOString().slice(0, 10),
          kdUpb,
          body.keterangan || "",
        ]
      );
      return NextResponse.json({ ok: true });
    }

    const noMutasi = String(body.no_mutasi || "").trim();
    const kdUpbLama = String(body.kd_upb_lama || session.kd_upb || "").trim();
    const kdUpbBaru = String(body.kd_upb_baru || "").trim();
    if (!noMutasi || !kdUpbLama || !kdUpbBaru) {
      return NextResponse.json(
        { error: "Nomor Mutasi, UPB Asal, dan UPB Tujuan wajib diisi" },
        { status: 400 }
      );
    }
    await query(
      `INSERT INTO tbl_mutasi_${safeKib}_head
        (no_mutasi, tgl_mutasi, kd_upb_lama, kd_upb_baru, status, keterangan, nm_upb_baru)
       VALUES ($1, $2, $3, $4, 0, $5, $6)`,
      [
        noMutasi,
        body.tgl_mutasi || new Date().toISOString().slice(0, 10),
        kdUpbLama,
        kdUpbBaru,
        body.keterangan || "",
        body.nm_upb_baru || "",
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST mutasi/hapus error:", error);
    return NextResponse.json({ error: "Gagal menyimpan usulan" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);

  try {
    const body = await request.json();
    const mode = body.mode === "hapus" ? "hapus" : "mutasi";
    const kib = String(body.kib || "b").toLowerCase();
    const safeKib = VALID_KIBS.includes(kib as (typeof VALID_KIBS)[number]) ? kib : "b";
    const status = Number(body.status ?? 1);

    if (mode === "hapus") {
      if (!cap.canApproveHapus) {
        return NextResponse.json(
          { error: "Hanya Bidang Aset / Admin yang dapat mengesahkan Penghapusan BMD" },
          { status: 403 }
        );
      }
      await query(
        `UPDATE tbl_hapus_${safeKib}_head SET status = $1, tgl_hapus = COALESCE(tgl_hapus, CURRENT_DATE) WHERE no_hapus = $2`,
        [status, body.no_hapus]
      );
      return NextResponse.json({ ok: true });
    }

    if (!cap.canVerifyMutasi) {
      return NextResponse.json(
        { error: "Hanya Staff/Kasi Bidang Aset atau Admin yang dapat memverifikasi Mutasi (G07)" },
        { status: 403 }
      );
    }
    await query(
      `UPDATE tbl_mutasi_${safeKib}_head SET status = $1 WHERE no_mutasi = $2`,
      [status, body.no_mutasi]
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH mutasi/hapus error:", error);
    return NextResponse.json({ error: "Gagal memverifikasi dokumen" }, { status: 500 });
  }
}
