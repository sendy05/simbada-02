import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope, getRoleCapability } from "@/lib/rbac";

const SORT_COLUMNS: Record<string, string> = {
  id: "r.id",
  tgl: "r.tgl",
  kd_barang: "r.kd_barang",
  nm_barang: "r.nm_barang",
  nm_rekening: "r.kd_rekening",
  keterangan: "r.keterangan",
  jumlah: "r.jumlah",
  harga: "r.harga",
  total: "(COALESCE(r.jumlah,0) * COALESCE(r.harga,0))",
};

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const jenis = searchParams.get("jenis") === "rkpbmd" ? "rkpbmd" : "rkbmd";
  const table = jenis === "rkpbmd" ? "tbl_rkpbmd" : "tbl_rkbmd";
  const kdUpb = (searchParams.get("kd_upb") || "").trim();
  const exactUpb = searchParams.get("exact_upb") === "1";
  const tahun = (searchParams.get("tahun") || "").trim();
  const q = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(200, Math.max(10, Number(searchParams.get("limit") || 25)));
  const offset = (page - 1) * limit;
  const sortKey = searchParams.get("sort") || "id";
  const sortDir = searchParams.get("dir") === "asc" ? "ASC" : "DESC";
  const orderSql = `${SORT_COLUMNS[sortKey] || "r.id"} ${sortDir}, r.id DESC`;

  try {
    const params: unknown[] = [];
    const where: string[] = [];
    const scope = buildUpbScope(session, "r.kd_upb", params, kdUpb);
    if (scope) where.push(scope);
    if (exactUpb && kdUpb) {
      params.push(kdUpb);
      where.push(`r.kd_upb = $${params.length}`);
    }
    if (tahun && /^\d{4}$/.test(tahun)) {
      params.push(`${tahun}-01-01`, `${tahun}-12-31`);
      where.push(`r.tgl BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
    }
    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      where.push(
        `(r.nm_barang ILIKE $${idx} OR r.kd_barang ILIKE $${idx} OR r.nm_kegiatan ILIKE $${idx} OR r.nm_rekening ILIKE $${idx} OR r.kd_rekening ILIKE $${idx} OR r.keterangan ILIKE $${idx})`
      );
    }
    const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [cnt, data] = await Promise.all([
      query<{ total: string; total_nilai: string }>(
        `SELECT COUNT(*)::text AS total, COALESCE(SUM(COALESCE(r.jumlah,0) * COALESCE(r.harga,0)), 0)::text AS total_nilai
         FROM ${table} r ${wSql}`,
        params
      ),
      query<Record<string, unknown>>(
        `SELECT r.*, u.nm_upb
         FROM ${table} r
         LEFT JOIN ms_upb u ON u.kd_upb = r.kd_upb
         ${wSql}
         ORDER BY ${orderSql}
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ]);

    // Resolve empty nm_rekening / nm_kegiatan on returned page rows cleanly
    const rows = data.rows;
    const missingRek = Array.from(
      new Set(
        rows
          .filter((r) => !String(r.nm_rekening || "").trim() && String(r.kd_rekening || "").trim())
          .map((r) => String(r.kd_rekening).trim())
      )
    );
    const missingKeg = Array.from(
      new Set(
        rows
          .filter((r) => !String(r.nm_kegiatan || "").trim() && String(r.kd_kegiatan || "").trim())
          .map((r) => String(r.kd_kegiatan).trim())
      )
    );

    if (missingRek.length > 0) {
      const rekRes = await query<{ kd: string; nm: string }>(
        `SELECT kd, nm FROM (
           SELECT TRIM(kd_rekening) AS kd, TRIM(nm_rekening) AS nm, 1 AS prio
           FROM tbl_rkbmd WHERE TRIM(kd_rekening) = ANY($1::text[]) AND TRIM(COALESCE(nm_rekening,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_rek5) AS kd, TRIM(nm_rek5) AS nm, 2 AS prio
           FROM trdpengadaan_modal WHERE TRIM(kd_rek5) = ANY($1::text[]) AND TRIM(COALESCE(nm_rek5,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_rek5) AS kd, TRIM(nm_rek5) AS nm, 3 AS prio
           FROM ms_rek5 WHERE TRIM(kd_rek5) = ANY($1::text[]) AND TRIM(COALESCE(nm_rek5,'')) <> ''
         ) x ORDER BY prio ASC`,
        [missingRek]
      );
      const rekMap = new Map<string, string>();
      for (const item of rekRes.rows) {
        if (!rekMap.has(item.kd)) rekMap.set(item.kd, item.nm);
      }
      for (const r of rows) {
        const kd = String(r.kd_rekening || "").trim();
        if (!String(r.nm_rekening || "").trim() && kd && rekMap.has(kd)) {
          r.nm_rekening_resolved = rekMap.get(kd);
        }
      }
    }

    if (missingKeg.length > 0) {
      const kegRes = await query<{ kd: string; nm: string }>(
        `SELECT kd, nm FROM (
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 1 AS prio
           FROM tbl_rkbmd WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 2 AS prio
           FROM m_giat WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
         ) x ORDER BY prio ASC`,
        [missingKeg]
      );
      const kegMap = new Map<string, string>();
      for (const item of kegRes.rows) {
        if (!kegMap.has(item.kd)) kegMap.set(item.kd, item.nm);
      }
      for (const r of rows) {
        const kd = String(r.kd_kegiatan || "").trim();
        if (!String(r.nm_kegiatan || "").trim() && kd && kegMap.has(kd)) {
          r.nm_kegiatan_resolved = kegMap.get(kd);
        }
      }
    }

    return NextResponse.json({
      jenis,
      total: Number(cnt.rows[0]?.total || 0),
      totalNilai: Number(cnt.rows[0]?.total_nilai || 0),
      page,
      limit,
      rows,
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
        String(body.jumlah_maximum ?? body.jumlah ?? "1"),
        String(body.jumlah_optimal ?? "0"),
      ]
    );
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error("POST perencanaan error:", error);
    return NextResponse.json({ error: "Gagal menyimpan perencanaan" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWritePerencanaan) {
    return NextResponse.json({ error: "Tidak memiliki izin mengubah perencanaan" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const jenis = body.jenis === "rkpbmd" ? "rkpbmd" : "rkbmd";
    const id = Number(body.id);
    if (!id || !body.nm_barang) {
      return NextResponse.json({ error: "ID dan Nama Barang wajib diisi" }, { status: 400 });
    }

    if (jenis === "rkpbmd") {
      await query(
        `UPDATE tbl_rkpbmd
         SET tgl = $1, kd_barang = $2, nm_barang = $3, kd_kegiatan = $4, nm_kegiatan = $5,
             kd_rekening = $6, nm_rekening = $7, merk = $8, jumlah = $9, harga = $10,
             satuan = $11, keterangan = $12, kondisi = $13, "user" = $14, tgl_update = NOW()
         WHERE id = $15`,
        [
          body.tgl || new Date().toISOString().slice(0, 10),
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
          body.kondisi || "Baik",
          session.username,
          id,
        ]
      );
      return NextResponse.json({ ok: true, id });
    }

    await query(
      `UPDATE tbl_rkbmd
       SET tgl = $1, kd_barang = $2, nm_barang = $3, kd_kegiatan = $4, nm_kegiatan = $5,
           kd_rekening = $6, nm_rekening = $7, merk = $8, jumlah = $9, harga = $10,
           satuan = $11, keterangan = $12, jumlah_maximum = $13, jumlah_optimal = $14,
           "user" = $15, tgl_update = NOW()
       WHERE id = $16`,
      [
        body.tgl || new Date().toISOString().slice(0, 10),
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
        String(body.jumlah_maximum ?? body.jumlah ?? "1"),
        String(body.jumlah_optimal ?? "0"),
        session.username,
        id,
      ]
    );
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("PUT perencanaan error:", error);
    return NextResponse.json({ error: "Gagal memperbarui perencanaan" }, { status: 500 });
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
