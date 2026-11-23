import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope, getRoleCapability } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const jenis = searchParams.get("jenis") === "rkpbmd" ? "rkpbmd" : "rkbmd";
  const table = jenis === "rkpbmd" ? "tbl_rkpbmd" : "tbl_rkbmd";
  const kdUpb = (searchParams.get("kd_upb") || "").trim();
  const tahun = (searchParams.get("tahun") || "").trim();
  const q = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") || 25)));
  const offset = (page - 1) * limit;

  try {
    const params: unknown[] = [];
    const where: string[] = [];
    const scope = buildUpbScope(session, "r.kd_upb", params, kdUpb);
    if (scope) where.push(scope);
    if (tahun && /^\d{4}$/.test(tahun)) {
      params.push(`${tahun}-01-01`, `${tahun}-12-31`);
      where.push(`r.tgl BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
    }
    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      where.push(
        `(r.nm_barang ILIKE $${idx} OR r.kd_barang ILIKE $${idx} OR r.nm_kegiatan ILIKE $${idx} OR r.nm_rekening ILIKE $${idx})`
      );
    }
    const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [cnt, data] = await Promise.all([
      query<{ total: string; total_nilai: string }>(
        `SELECT COUNT(*)::text AS total, COALESCE(SUM(COALESCE(r.jumlah,0) * COALESCE(r.harga,0)), 0)::text AS total_nilai
         FROM ${table} r ${wSql}`,
        params
      ),
      query(
        `SELECT r.*, u.nm_upb
         FROM ${table} r
         LEFT JOIN ms_upb u ON u.kd_upb = r.kd_upb
         ${wSql}
         ORDER BY r.id DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ]);

    return NextResponse.json({
      jenis,
      total: Number(cnt.rows[0]?.total || 0),
      totalNilai: Number(cnt.rows[0]?.total_nilai || 0),
      page,
      limit,
      rows: data.rows,
    });
  } catch (error) {
    console.error("GET perencanaan error:", error);
    return NextResponse.json({ error: "Gagal memuat data perencanaan" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWritePerencanaan) {
    return NextResponse.json({ error: "Tidak memiliki izin menambah perencanaan" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const jenis = body.jenis === "rkpbmd" ? "rkpbmd" : "rkbmd";
    const kdUpb = session.level === "4" ? session.kd_upb : String(body.kd_upb || session.kd_upb || "").trim();
    if (!kdUpb || !body.nm_barang) {
      return NextResponse.json({ error: "UPB dan Nama Barang wajib diisi" }, { status: 400 });
    }

    if (jenis === "rkpbmd") {
      const { rows } = await query(
        `INSERT INTO tbl_rkpbmd
          (tgl, kd_upb, kd_barang, nm_barang, kd_kegiatan, nm_kegiatan, kd_rekening, nm_rekening,
           merk, jumlah, harga, satuan, keterangan, "user", tgl_update, pengguna_barang, status_barang, kondisi)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,NOW(),$15,$16,$17)
         RETURNING id`,
        [
          body.tgl || new Date().toISOString().slice(0, 10),
          kdUpb,
          body.kd_barang || "",
          body.nm_barang,
          body.kd_kegiatan || "",
          body.nm_kegiatan || "",
          body.kd_rekening || "",
          body.nm_rekening || "",
          body.merk || "",
          Number(body.jumlah || 1),
          Number(body.harga || 0),
          body.satuan || "Unit",
          body.keterangan || "",
          session.username,
          body.pengguna_barang || "",
          body.status_barang || "Digunakan",
          body.kondisi || "Baik",
        ]
      );
      return NextResponse.json({ ok: true, id: rows[0]?.id });
    }

    const { rows } = await query(
      `INSERT INTO tbl_rkbmd
        (tgl, kd_upb, kd_barang, nm_barang, kd_kegiatan, nm_kegiatan, kd_rekening, nm_rekening,
         merk, jumlah, harga, satuan, keterangan, "user", tgl_update, pengguna_barang, jumlah_maximum, jumlah_optimal)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,NOW(),$15,$16,$17)
       RETURNING id`,
      [
        body.tgl || new Date().toISOString().slice(0, 10),
        kdUpb,
        body.kd_barang || "",
        body.nm_barang,
        body.kd_kegiatan || "",
        body.nm_kegiatan || "",
        body.kd_rekening || "",
        body.nm_rekening || "",
        body.merk || "",
        Number(body.jumlah || 1),
        Number(body.harga || 0),
        body.satuan || "Unit",
        body.keterangan || "",
        session.username,
        body.pengguna_barang || "",
        String(body.jumlah_maximum || body.jumlah || "1"),
        String(body.jumlah_optimal || "0"),
      ]
    );
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("POST perencanaan error:", error);
    return NextResponse.json({ error: "Gagal menyimpan perencanaan" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWritePerencanaan) {
    return NextResponse.json({ error: "Tidak memiliki izin menghapus perencanaan" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const jenis = searchParams.get("jenis") === "rkpbmd" ? "rkpbmd" : "rkbmd";
  const table = jenis === "rkpbmd" ? "tbl_rkpbmd" : "tbl_rkbmd";
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });

  await query(`DELETE FROM ${table} WHERE id = $1`, [id]);
  return NextResponse.json({ ok: true });
}
