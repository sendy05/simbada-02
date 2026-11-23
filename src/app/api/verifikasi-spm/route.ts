import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildSkpdScope, getRoleCapability } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tahap = searchParams.get("tahap") || "1"; // 1=Pemeriksaan Staff, 2=Pengesahan Kasi, 3=Persetujuan Admin Super
  const status = (searchParams.get("status") || "").trim();
  const kdSkpd = (searchParams.get("kd_skpd") || "").trim();
  const tahun = (searchParams.get("tahun") || "").trim();
  const q = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") || 25)));
  const offset = (page - 1) * limit;

  try {
    const params: unknown[] = [];
    const where: string[] = [];

    const scope = buildSkpdScope(session, "v.kd_skpd", params, kdSkpd);
    if (scope) where.push(scope);

    if (tahun && /^\d{4}$/.test(tahun)) {
      params.push(`${tahun}-01-01`, `${tahun}-12-31`);
      where.push(`v.tgl_spm BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
    }

    if (status === "belum") {
      where.push("(v.status IS NULL OR TRIM(v.status) = '')");
    } else if (status) {
      params.push(status);
      where.push(`v.status = $${params.length}`);
    }

    if (tahap === "2") {
      // Pengesahan Kasi: utamakan yang sudah diperiksa staff
      where.push("(v.user_staff IS NOT NULL AND TRIM(v.user_staff) <> '')");
    } else if (tahap === "3") {
      // Persetujuan Final: sudah disahkan Kasi
      where.push("(v.user_kasi IS NOT NULL AND TRIM(v.user_kasi) <> '')");
    }

    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      where.push(
        `(v.no_spm ILIKE $${idx} OR v.nm_rek6 ILIKE $${idx} OR v.nm_kegiatan ILIKE $${idx} OR v.nm_sub_kegiatan ILIKE $${idx} OR v.kd_skpd ILIKE $${idx})`
      );
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [statsRes, countRes, rowsRes] = await Promise.all([
      query<{
        t1_pending: string;
        t2_pending: string;
        t3_done: string;
        koreksi: string;
      }>(
        `SELECT
           COUNT(*) FILTER (WHERE user_staff IS NULL OR TRIM(user_staff) = '')::text AS t1_pending,
           COUNT(*) FILTER (WHERE user_staff IS NOT NULL AND TRIM(user_staff) <> '' AND (user_kasi IS NULL OR TRIM(user_kasi) = ''))::text AS t2_pending,
           COUNT(*) FILTER (WHERE user_kasi IS NOT NULL AND TRIM(user_kasi) <> '')::text AS t3_done,
           COUNT(*) FILTER (WHERE status = 'Koreksi')::text AS koreksi
         FROM tbl_verifikasi_spm`
      ),
      query<{ total: string; total_nilai: string }>(
        `SELECT COUNT(*)::text AS total, COALESCE(SUM(v.nilai), 0)::text AS total_nilai
         FROM tbl_verifikasi_spm v ${whereSql}`,
        params
      ),
      query(
        `SELECT v.ctid::text AS row_id, v.no_spm, v.tgl_spm, v.kd_skpd, v.kd_unit,
                COALESCE(u.nm_unit, v.kd_skpd) AS nm_skpd,
                v.kd_kegiatan, v.nm_kegiatan, v.kd_sub_kegiatan, v.nm_sub_kegiatan,
                v.kd_rek6, v.nm_rek6, v.nilai, v.status, v.ket, v.tindak_lanjut,
                v.user_staff, v.tgl_updatestaff, v.user_kasi, v.tgl_updatekasi
         FROM tbl_verifikasi_spm v
         LEFT JOIN LATERAL (
           SELECT nm_unit FROM ms_unit WHERE kd_skpd = v.kd_skpd OR kd_skpd_baru = v.kd_skpd LIMIT 1
         ) u ON true
         ${whereSql}
         ORDER BY v.tgl_spm DESC NULLS LAST, v.no_spm DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ]);

    return NextResponse.json({
      tahap,
      total: Number(countRes.rows[0]?.total || 0),
      totalNilai: Number(countRes.rows[0]?.total_nilai || 0),
      page,
      limit,
      queue: {
        t1Pending: Number(statsRes.rows[0]?.t1_pending || 0),
        t2Pending: Number(statsRes.rows[0]?.t2_pending || 0),
        t3Done: Number(statsRes.rows[0]?.t3_done || 0),
        koreksi: Number(statsRes.rows[0]?.koreksi || 0),
      },
      rows: rowsRes.rows,
    });
  } catch (error) {
    console.error("GET verifikasi-spm error:", error);
    return NextResponse.json({ error: "Gagal mengambil data verifikasi SPM" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cap = getRoleCapability(session.id_grup);
  try {
    const body = await request.json();
    const tahap = String(body.tahap || "1");
    const noSpm = String(body.no_spm || "").trim();
    const kdRek6 = String(body.kd_rek6 || "").trim();
    const status = String(body.status || "Sudah Sesuai").trim();
    const ket = String(body.ket || "").trim();

    if (!noSpm) {
      return NextResponse.json({ error: "Nomor SPM wajib diisi" }, { status: 400 });
    }

    if (tahap === "1") {
      if (!cap.canVerifySpm1) {
        return NextResponse.json(
          { error: "Hanya Staff Bidang Aset / Admin Super yang dapat melakukan Pemeriksaan SPM (V01)" },
          { status: 403 }
        );
      }
      await query(
        `UPDATE tbl_verifikasi_spm
         SET status = $1,
             ket = $2,
             tindak_lanjut = CASE WHEN $1 = 'Koreksi' THEN '0' ELSE '1' END,
             user_staff = $3,
             tgl_updatestaff = NOW()
         WHERE no_spm = $4 AND ($5 = '' OR kd_rek6 = $5)`,
        [status, ket, session.username, noSpm, kdRek6]
      );
      return NextResponse.json({ ok: true, message: "Pemeriksaan SPM (V01) berhasil disimpan" });
    }

    if (tahap === "2") {
      if (!cap.canVerifySpm2) {
        return NextResponse.json(
          { error: "Hanya Kasi Bidang Aset / Admin Super yang dapat melakukan Pengesahan SPM (V02)" },
          { status: 403 }
        );
      }
      await query(
        `UPDATE tbl_verifikasi_spm
         SET status = $1,
             ket = CASE WHEN $2 <> '' THEN $2 ELSE ket END,
             tindak_lanjut = CASE WHEN $1 = 'Koreksi' THEN '0' ELSE '2' END,
             user_kasi = $3,
             tgl_updatekasi = NOW()
         WHERE no_spm = $4 AND ($5 = '' OR kd_rek6 = $5)`,
        [status, ket, session.username, noSpm, kdRek6]
      );
      return NextResponse.json({ ok: true, message: "Pengesahan SPM (V02) berhasil disimpan" });
    }

    if (tahap === "3") {
      if (!cap.canApproveSpm3) {
        return NextResponse.json(
          { error: "Hanya Admin Super yang dapat melakukan Persetujuan Final SPM (V03)" },
          { status: 403 }
        );
      }
      await query(
        `UPDATE tbl_verifikasi_spm
         SET status = $1,
             ket = CASE WHEN $2 <> '' THEN $2 ELSE ket END,
             tindak_lanjut = '3',
             user_kasi = COALESCE(NULLIF(TRIM(user_kasi), ''), $3),
             tgl_updatekasi = COALESCE(tgl_updatekasi, NOW())
         WHERE no_spm = $4 AND ($5 = '' OR kd_rek6 = $5)`,
        [status, ket, session.username, noSpm, kdRek6]
      );
      return NextResponse.json({ ok: true, message: "Persetujuan Final SPM (V03) berhasil disimpan" });
    }

    return NextResponse.json({ error: "Tahap verifikasi tidak valid" }, { status: 400 });
  } catch (error) {
    console.error("PATCH verifikasi-spm error:", error);
    return NextResponse.json({ error: "Gagal menyimpan verifikasi SPM" }, { status: 500 });
  }
}
