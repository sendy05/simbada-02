import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope, getRoleCapability } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get("entity") || "unit";
  const q = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") || 30)));
  const offset = (page - 1) * limit;

  try {
    const params: unknown[] = [];
    const where: string[] = [];

    if (entity === "provinsi") {
      const { rows } = await query(`SELECT kd_prov, nm_prov FROM ms_provinsi ORDER BY kd_prov`);
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "kabupaten") {
      const { rows } = await query(`SELECT kd_prov, kd_kab_kota, nm_kab_kota FROM ms_kab_kota ORDER BY kd_kab_kota`);
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "bidang") {
      const { rows } = await query(`SELECT kd_bidang, nm_bidang FROM ms_bidang ORDER BY kd_bidang`);
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "unit") {
      if (session.level !== "1" && session.kd_unit) {
        params.push(session.kd_unit);
        where.push(`kd_unit = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_unit ILIKE $${params.length} OR nm_unit ILIKE $${params.length} OR kd_skpd ILIKE $${params.length})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT kd_prov, kd_kab_kota, kd_bidang, kd_unit, nm_unit, kd_skpd, kd_skpd_baru, alamat
         FROM ms_unit ${wSql} ORDER BY kd_unit`,
        params
      );
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "sub_unit") {
      if (session.level !== "1" && session.kd_unit) {
        params.push(session.kd_unit);
        where.push(`kd_unit = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_sub ILIKE $${params.length} OR nm_sub_unit ILIKE $${params.length})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT kd_unit, kd_sub, nm_sub_unit, kd_skpd, kd_skpd_baru
         FROM ms_sub_unit ${wSql} ORDER BY kd_sub LIMIT 250`,
        params
      );
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "upb") {
      const scope = buildUpbScope(session, "kd_upb", params);
      if (scope) where.push(scope);
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_upb ILIKE $${params.length} OR nm_upb ILIKE $${params.length})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM ms_upb ${wSql}`, params),
        query(
          `SELECT kd_unit, kd_sub, kd_upb, nm_upb, kd_skpd, kd_skpd_baru
           FROM ms_upb ${wSql} ORDER BY kd_upb LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({ total: Number(cnt.rows[0]?.total || 0), rows: data.rows, page, limit });
    }
    if (entity === "ruangan") {
      const scope = buildUpbScope(session, "r.kd_upb", params);
      if (scope) where.push(scope);
      if (q) {
        params.push(`%${q}%`);
        where.push(
          `(r.kd_ruangan ILIKE $${params.length} OR r.nm_ruangan ILIKE $${params.length} OR r.penanggungjawab ILIKE $${params.length} OR u.nm_upb ILIKE $${params.length})`
        );
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string }>(
          `SELECT COUNT(*)::text AS total FROM ms_ruangan r LEFT JOIN ms_upb u ON u.kd_upb = r.kd_upb ${wSql}`,
          params
        ),
        query(
          `SELECT r.kd_upb, COALESCE(u.nm_upb, r.kd_upb) AS nm_upb, r.kd_ruangan, r.nm_ruangan,
                  r.penanggungjawab, r.nip_penanggungjawab
           FROM ms_ruangan r
           LEFT JOIN ms_upb u ON u.kd_upb = r.kd_upb
           ${wSql}
           ORDER BY r.kd_upb, r.kd_ruangan
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({ total: Number(cnt.rows[0]?.total || 0), rows: data.rows, page, limit });
    }

    // Kodefikasi Aset (B01..B05 + rek_108 + ms_akun8)
    if (entity === "akun1") {
      const { rows } = await query(`SELECT kd_aset1, nm_aset1, kd_aset1_108, nm_aset1_108, kd_rek6 FROM ms_akun1 ORDER BY kd_aset1`);
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "akun2") {
      const { rows } = await query(`SELECT kd_aset1, kd_aset2, nm_aset2 FROM ms_akun2 ORDER BY kd_aset2`);
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "akun3") {
      const { rows } = await query(`SELECT kd_aset1, kd_aset2, kd_aset3, nm_aset3, nilai_ekonomis FROM ms_akun3 ORDER BY kd_aset3`);
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "akun4") {
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_aset4 ILIKE $${params.length} OR nm_aset4 ILIKE $${params.length})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT kd_aset1, kd_aset2, kd_aset3, kd_aset4, nm_aset4 FROM ms_akun4 ${wSql} ORDER BY kd_aset4 LIMIT 200`,
        params
      );
      return NextResponse.json({ total: rows.length, rows });
    }
    if (entity === "akun5") {
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_aset5 ILIKE $${params.length} OR nm_aset5 ILIKE $${params.length} OR kd_aset108 ILIKE $${params.length})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM ms_akun5 ${wSql}`, params),
        query(
          `SELECT kd_aset1, kd_aset2, kd_aset3, kd_aset4, kd_aset5, nm_aset5, kd_aset108, kd_rek5, kd_rek6
           FROM ms_akun5 ${wSql} ORDER BY kd_aset5 LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({ total: Number(cnt.rows[0]?.total || 0), rows: data.rows, page, limit });
    }
    if (entity === "akun8") {
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_akun8 ILIKE $${params.length} OR nm_akun8 ILIKE $${params.length} OR spesifikasi ILIKE $${params.length})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM ms_akun8 ${wSql}`, params),
        query(
          `SELECT kd_akun7, kd_akun8, nm_akun8, spesifikasi, satuan, harga, kd_rek, status
           FROM ms_akun8 ${wSql} ORDER BY kd_akun8 LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({ total: Number(cnt.rows[0]?.total || 0), rows: data.rows, page, limit });
    }
    if (entity === "rek108") {
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_rek ILIKE $${params.length} OR nm_rek ILIKE $${params.length})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT kd_rek, nm_rek, space FROM rek_108 ${wSql} ORDER BY kd_rek LIMIT 300`,
        params
      );
      return NextResponse.json({ total: rows.length, rows });
    }

    return NextResponse.json({ total: 0, rows: [] });
  } catch (error) {
    console.error("GET master error:", error);
    return NextResponse.json({ error: "Gagal mengambil data master" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);

  try {
    const body = await request.json();
    const entity = String(body.entity || "");

    if (entity === "ruangan") {
      if (!cap.canWriteMaster && !cap.canWriteKib) {
        return NextResponse.json({ error: "Tidak memiliki izin menambah ruangan" }, { status: 403 });
      }
      const kdUpb = session.level === "4" ? session.kd_upb : String(body.kd_upb || session.kd_upb || "").trim();
      const kdRuangan = String(body.kd_ruangan || "").trim();
      const nmRuangan = String(body.nm_ruangan || "").trim();
      if (!kdUpb || !kdRuangan || !nmRuangan) {
        return NextResponse.json({ error: "UPB, Kode Ruangan, dan Nama Ruangan wajib diisi" }, { status: 400 });
      }
      await query(
        `INSERT INTO ms_ruangan (kd_prov, kd_kab_kota, kd_bidang, kd_unit, kd_sub, kd_upb, kd_ruangan, nm_ruangan, penanggungjawab, nip_penanggungjawab)
         VALUES ('12', '2.10', '', $1, $2, $3, $4, $5, $6, $7)`,
        [
          kdUpb.slice(0, 10),
          kdUpb.slice(0, 13),
          kdUpb,
          kdRuangan,
          nmRuangan,
          body.penanggungjawab || "",
          body.nip_penanggungjawab || "",
        ]
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Operasi master tidak didukung" }, { status: 400 });
  } catch (error) {
    console.error("POST master error:", error);
    return NextResponse.json({ error: "Gagal menyimpan data master" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWriteMaster && !cap.canWriteKib) {
    return NextResponse.json({ error: "Tidak memiliki izin menghapus data" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get("entity");
  if (entity === "ruangan") {
    const kdUpb = searchParams.get("kd_upb") || "";
    const kdRuangan = searchParams.get("kd_ruangan") || "";
    await query(`DELETE FROM ms_ruangan WHERE kd_upb = $1 AND kd_ruangan = $2`, [kdUpb, kdRuangan]);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Entity tidak valid" }, { status: 400 });
}
