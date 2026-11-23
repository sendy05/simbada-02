import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope, getRoleCapability } from "@/lib/rbac";

const ALLOWED_KIB: Record<
  string,
  {
    table: string;
    title: string;
    gol: string;
    hasKondisi: boolean;
    hasRuangan: boolean;
    extraSelect: string;
    searchCols: string[];
  }
> = {
  a: {
    table: "tbl_kib_a",
    title: "KIB A — Tanah",
    gol: "1",
    hasKondisi: false,
    hasRuangan: false,
    extraSelect:
      "k.status_tanah, k.no_sertifikat, k.tgl_sertifikat, k.luas, k.penggunaan, k.alamat, k.latitude, k.longitude",
    searchCols: ["k.nm_barang", "k.kd_aset5", "k.kd_aset108", "k.alamat", "k.no_sertifikat", "k.no_bukti"],
  },
  b: {
    table: "tbl_kib_b",
    title: "KIB B — Peralatan & Mesin",
    gol: "2",
    hasKondisi: true,
    hasRuangan: true,
    extraSelect:
      "k.kd_ruangan, k.merk, k.type, k.cc, k.bahan, k.nomor_pabrik, k.nomor_rangka, k.nomor_mesin, k.nomor_polisi, k.nomor_bpkb, k.kondisi, k.nilai_penyusutan, k.nilai_buku, k.masa_manfaat, k.pengguna, k.nip_pengguna, k.jabatan, k.no_pakta, k.lembaga_pinjam_pakai",
    searchCols: ["k.nm_barang", "k.kd_aset5", "k.kd_aset108", "k.merk", "k.type", "k.nomor_polisi", "k.nomor_rangka", "k.pengguna", "k.no_bukti"],
  },
  c: {
    table: "tbl_kib_c",
    title: "KIB C — Gedung & Bangunan",
    gol: "3",
    hasKondisi: true,
    hasRuangan: false,
    extraSelect:
      "k.bertingkat_tidak, k.beton_tidak, k.luas, k.lokasi, k.dokumen_tanggal, k.dokumen_nomor, k.status_tanah, k.kondisi, k.nilai_penyusutan, k.nilai_buku, k.masa_manfaat, k.pengguna",
    searchCols: ["k.nm_barang", "k.kd_aset5", "k.kd_aset108", "k.lokasi", "k.dokumen_nomor", "k.no_bukti"],
  },
  d: {
    table: "tbl_kib_d",
    title: "KIB D — Jalan, Irigasi & Jaringan",
    gol: "4",
    hasKondisi: true,
    hasRuangan: false,
    extraSelect:
      "k.panjang, k.lebar, k.luas, k.konstruksi, k.lokasi, k.dokumen_nomor, k.dokumen_tanggal, k.status_tanah, k.ruas_jalan, k.kondisi, k.nilai_penyusutan, k.nilai_buku, k.masa_manfaat",
    searchCols: ["k.nm_barang", "k.kd_aset5", "k.kd_aset108", "k.lokasi", "k.ruas_jalan", "k.konstruksi", "k.no_bukti"],
  },
  e: {
    table: "tbl_kib_e",
    title: "KIB E — Aset Tetap Lainnya",
    gol: "5",
    hasKondisi: true,
    hasRuangan: true,
    extraSelect:
      "k.kd_ruangan, k.judul, k.spesifikasi, k.asal, k.pencipta, k.bahan, k.jenis, k.kd_satuan, k.ukuran, k.kondisi",
    searchCols: ["k.nm_barang", "k.kd_aset5", "k.kd_aset108", "k.judul", "k.pencipta", "k.spesifikasi", "k.no_bukti"],
  },
  f: {
    table: "tbl_kib_f",
    title: "KIB F — Konstruksi Dalam Pengerjaan (KDP)",
    gol: "6",
    hasKondisi: true,
    hasRuangan: false,
    extraSelect:
      "k.bertingkat_tidak, k.beton_tidak, k.panjang, k.lebar, k.luas, k.lokasi, k.dokumen_nomor, k.dokumen_tanggal, k.status_tanah, k.kondisi, k.jumlah",
    searchCols: ["k.nm_barang", "k.kd_aset5", "k.kd_aset108", "k.lokasi", "k.dokumen_nomor", "k.no_bukti"],
  },
  g: {
    table: "tbl_kib_g",
    title: "KIB G — Aset Tak Berwujud",
    gol: "7",
    hasKondisi: true,
    hasRuangan: true,
    extraSelect:
      "k.kd_ruangan, k.merk, k.type, k.bahan, k.kondisi, k.nilai_penyusutan, k.nilai_buku, k.masa_manfaat, k.pengguna",
    searchCols: ["k.nm_barang", "k.kd_aset5", "k.kd_aset108", "k.merk", "k.type", "k.no_bukti"],
  },
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ jenis: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { jenis } = await context.params;
  const cfg = ALLOWED_KIB[jenis.toLowerCase()];
  if (!cfg) {
    return NextResponse.json({ error: "Jenis KIB tidak valid" }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") || 25)));
  const offset = (page - 1) * limit;
  const q = (searchParams.get("q") || "").trim();
  const kdUpb = (searchParams.get("kd_upb") || "").trim();
  const tahun = (searchParams.get("tahun") || "").trim();
  const kondisi = (searchParams.get("kondisi") || "").trim();
  const status = (searchParams.get("status") || "aktif").trim();

  try {
    const params: unknown[] = [];
    const where: string[] = [];

    const scopeClause = buildUpbScope(session, "k.kd_upb", params, kdUpb);
    if (scopeClause) where.push(scopeClause);

    if (status === "aktif") {
      where.push("COALESCE(k.status, 0) IN (0, 1)");
    } else if (status === "mutasi") {
      where.push("k.status = 2");
    } else if (status === "hapus") {
      where.push("k.status = 3");
    } else if (status === "usulan_hapus") {
      where.push("COALESCE(k.usulan, 0) > 0");
    }

    if (tahun && /^\d{4}$/.test(tahun)) {
      params.push(`${tahun}-01-01`, `${tahun}-12-31`);
      where.push(
        `k.tgl_perolehan BETWEEN $${params.length - 1}::date AND $${params.length}::date`
      );
    }

    if (kondisi && cfg.hasKondisi) {
      if (jenis === "b" || jenis === "g") {
        params.push(Number(kondisi));
        where.push(`k.kondisi = $${params.length}`);
      } else {
        params.push(kondisi);
        where.push(`TRIM(k.kondisi::text) = $${params.length}`);
      }
    }

    if (q) {
      params.push(`%${q}%`);
      const pIdx = params.length;
      where.push(`(${cfg.searchCols.map((c) => `${c} ILIKE $${pIdx}`).join(" OR ")})`);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const countSql = `SELECT COUNT(*)::text AS total, COALESCE(SUM(k.nilai), 0)::text AS total_nilai FROM ${cfg.table} k ${whereSql}`;
    const dataParams = [...params, limit, offset];
    const dataSql = `
      SELECT k.id, k.no_register, k.tgl_perolehan, k.tgl_buku, k.kd_upb,
             u.nm_upb, k.no_bukti, k.kd_aset1, k.kd_aset2, k.kd_aset3, k.kd_aset4, k.kd_aset5,
             k.kd_aset108, k.nm_barang, k.asal_usul, k.nilai, k.keterangan, k.status,
             k.usulan, k.ket_usulan, k.tgl_usulan, k.no_mutasi, k.no_hapus, k.jum,
             k."user" AS updated_by, k.tgl_update,
             ${cfg.extraSelect}
      FROM ${cfg.table} k
      LEFT JOIN ms_upb u ON u.kd_upb = k.kd_upb
      ${whereSql}
      ORDER BY k.id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
    `;

    const [countRes, dataRes] = await Promise.all([
      query<{ total: string; total_nilai: string }>(countSql, params),
      query(dataSql, dataParams),
    ]);

    return NextResponse.json({
      jenis: jenis.toLowerCase(),
      title: cfg.title,
      total: Number(countRes.rows[0]?.total || 0),
      totalNilai: Number(countRes.rows[0]?.total_nilai || 0),
      page,
      limit,
      rows: dataRes.rows,
    });
  } catch (error) {
    console.error(`GET KIB ${jenis} error:`, error);
    return NextResponse.json({ error: "Gagal mengambil data KIB" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ jenis: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWriteKib) {
    return NextResponse.json(
      { error: `Role ${cap.nm_grup} tidak memiliki izin menambah data KIB` },
      { status: 403 }
    );
  }

  const { jenis } = await context.params;
  const k = jenis.toLowerCase();
  const cfg = ALLOWED_KIB[k];
  if (!cfg) return NextResponse.json({ error: "Jenis KIB tidak valid" }, { status: 400 });

  try {
    const body = await request.json();
    const kdUpb =
      session.level === "4"
        ? session.kd_upb
        : String(body.kd_upb || session.kd_upb || "").trim();

    if (!kdUpb || !body.nm_barang) {
      return NextResponse.json(
        { error: "UPB dan Nama Barang wajib diisi" },
        { status: 400 }
      );
    }

    // Auto next register for this UPB + kd_aset5
    const regRes = await query<{ next_reg: string }>(
      `SELECT (COALESCE(MAX(no_register), 0) + 1)::text AS next_reg
       FROM ${cfg.table} WHERE kd_upb = $1 AND kd_aset5 = $2`,
      [kdUpb, body.kd_aset5 || ""]
    );
    const nextReg = Number(regRes.rows[0]?.next_reg || 1);

    const commonCols: Record<string, unknown> = {
      no_register: nextReg,
      tgl_perolehan: body.tgl_perolehan || new Date().toISOString().slice(0, 10),
      tgl_buku: body.tgl_buku || body.tgl_perolehan || new Date().toISOString().slice(0, 10),
      kd_upb: kdUpb,
      kd_pemilik: 12,
      no_bukti: body.no_bukti || "",
      kd_aset1: body.kd_aset1 || cfg.gol,
      kd_aset2: body.kd_aset2 || "",
      kd_aset3: body.kd_aset3 || "",
      kd_aset4: body.kd_aset4 || "",
      kd_aset5: body.kd_aset5 || "",
      kd_aset108: body.kd_aset108 || body.kd_aset5 || "",
      nm_barang: body.nm_barang,
      asal_usul: body.asal_usul || "Pembelian",
      nilai: Number(body.nilai || 0),
      keterangan: body.keterangan || "",
      status: 0,
      usulan: 0,
      jum: Number(body.jum || 1),
      user: session.username,
      tgl_update: new Date().toISOString(),
      aksi: "INSERT",
    };

    if (k === "a") {
      Object.assign(commonCols, {
        status_tanah: body.status_tanah || "",
        no_sertifikat: body.no_sertifikat || "",
        tgl_sertifikat: body.tgl_sertifikat || null,
        luas: Number(body.luas || 0),
        penggunaan: body.penggunaan || "",
        alamat: body.alamat || "",
        latitude: body.latitude || "",
        longitude: body.longitude || "",
        pelihara: 0,
      });
    } else if (k === "b") {
      Object.assign(commonCols, {
        kd_ruangan: body.kd_ruangan || "",
        merk: body.merk || "",
        type: body.type || "",
        cc: body.cc || "",
        bahan: body.bahan || "",
        nomor_pabrik: body.nomor_pabrik || "",
        nomor_rangka: body.nomor_rangka || "",
        nomor_mesin: body.nomor_mesin || "",
        nomor_polisi: body.nomor_polisi || "",
        nomor_bpkb: body.nomor_bpkb || "",
        kondisi: Number(body.kondisi || 1),
        masa_manfaat: body.masa_manfaat || "5",
        pengguna: body.pengguna || "",
        nip_pengguna: body.nip_pengguna || "",
        jabatan: body.jabatan || "",
        kd_paket: 0,
        pelihara: 0,
        pakta: 0,
      });
    } else if (k === "c") {
      Object.assign(commonCols, {
        bertingkat_tidak: body.bertingkat_tidak || "Tidak",
        beton_tidak: body.beton_tidak || "Beton",
        luas: String(body.luas || "0"),
        lokasi: body.lokasi || "",
        dokumen_nomor: body.dokumen_nomor || "",
        dokumen_tanggal: body.dokumen_tanggal || null,
        status_tanah: body.status_tanah || "",
        kondisi: String(body.kondisi || "1"),
        masa_manfaat: body.masa_manfaat || "50",
        pelihara: 0,
      });
    } else if (k === "d") {
      Object.assign(commonCols, {
        panjang: String(body.panjang || "0"),
        lebar: String(body.lebar || "0"),
        luas: String(body.luas || "0"),
        konstruksi: body.konstruksi || "",
        lokasi: body.lokasi || "",
        ruas_jalan: body.ruas_jalan || "",
        dokumen_nomor: body.dokumen_nomor || "",
        dokumen_tanggal: body.dokumen_tanggal || null,
        kondisi: String(body.kondisi || "1"),
        masa_manfaat: body.masa_manfaat || "10",
        pelihara: 0,
        kd_paket: 0,
      });
    } else if (k === "e") {
      Object.assign(commonCols, {
        kd_ruangan: body.kd_ruangan || "",
        judul: body.judul || body.nm_barang,
        spesifikasi: body.spesifikasi || "",
        asal: body.asal || "",
        pencipta: body.pencipta || "",
        bahan: body.bahan || "",
        jenis: body.jenis || "",
        ukuran: body.ukuran || "",
        kondisi: String(body.kondisi || "1"),
      });
    } else if (k === "f") {
      Object.assign(commonCols, {
        bertingkat_tidak: body.bertingkat_tidak || "Tidak",
        beton_tidak: body.beton_tidak || "Beton",
        luas: String(body.luas || "0"),
        lokasi: body.lokasi || "",
        dokumen_nomor: body.dokumen_nomor || "",
        dokumen_tanggal: body.dokumen_tanggal || null,
        kondisi: String(body.kondisi || "1"),
      });
    } else if (k === "g") {
      Object.assign(commonCols, {
        kd_ruangan: body.kd_ruangan || "",
        merk: body.merk || "",
        type: body.type || "",
        bahan: body.bahan || "",
        kondisi: Number(body.kondisi || 1),
        masa_manfaat: body.masa_manfaat || "4",
        pengguna: body.pengguna || "",
        kd_paket: 0,
        pelihara: 0,
      });
    }

    const keys = Object.keys(commonCols);
    const colsSql = keys.map((c) => `"${c}"`).join(", ");
    const valsSql = keys.map((_, i) => `$${i + 1}`).join(", ");
    const values = keys.map((c) => commonCols[c]);

    const { rows } = await query(
      `INSERT INTO ${cfg.table} (${colsSql}) VALUES (${valsSql}) RETURNING id`,
      values
    );

    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (error) {
    console.error(`POST KIB ${jenis} error:`, error);
    return NextResponse.json({ error: "Gagal menyimpan data KIB" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ jenis: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWriteKib && !cap.canProposeMutasiHapus) {
    return NextResponse.json({ error: "Tidak memiliki izin mengubah data KIB" }, { status: 403 });
  }

  const { jenis } = await context.params;
  const cfg = ALLOWED_KIB[jenis.toLowerCase()];
  if (!cfg) return NextResponse.json({ error: "Jenis KIB tidak valid" }, { status: 400 });

  try {
    const body = await request.json();
    const id = Number(body.id);
    if (!id) return NextResponse.json({ error: "ID barang tidak valid" }, { status: 400 });

    const allowedEditable = new Set([
      "nm_barang",
      "tgl_perolehan",
      "no_bukti",
      "asal_usul",
      "nilai",
      "keterangan",
      "kd_ruangan",
      "merk",
      "type",
      "cc",
      "bahan",
      "nomor_pabrik",
      "nomor_rangka",
      "nomor_mesin",
      "nomor_polisi",
      "nomor_bpkb",
      "kondisi",
      "pengguna",
      "nip_pengguna",
      "jabatan",
      "luas",
      "alamat",
      "lokasi",
      "status_tanah",
      "no_sertifikat",
      "tgl_sertifikat",
      "penggunaan",
      "bertingkat_tidak",
      "beton_tidak",
      "dokumen_nomor",
      "dokumen_tanggal",
      "panjang",
      "lebar",
      "konstruksi",
      "ruas_jalan",
      "judul",
      "spesifikasi",
      "pencipta",
      "usulan",
      "ket_usulan",
      "tgl_usulan",
      "tgl_ubah_kondisi",
      "status",
    ]);

    const sets: string[] = [];
    const params: unknown[] = [];

    for (const [key, val] of Object.entries(body)) {
      if (allowedEditable.has(key)) {
        params.push(val === "" && key.startsWith("tgl_") ? null : val);
        sets.push(`"${key}" = $${params.length}`);
      }
    }

    params.push(session.username, new Date().toISOString(), "UPDATE");
    sets.push(`"user" = $${params.length - 2}`, `tgl_update = $${params.length - 1}`, `aksi = $${params.length}`);

    params.push(id);
    const idIdx = params.length;

    const scopeWhere = buildUpbScope(session, "kd_upb", params);
    const whereSql = scopeWhere ? `id = $${idIdx} AND ${scopeWhere}` : `id = $${idIdx}`;

    const res = await query(`UPDATE ${cfg.table} SET ${sets.join(", ")} WHERE ${whereSql}`, params);
    if (res.rowCount === 0) {
      return NextResponse.json({ error: "Data tidak ditemukan atau di luar kewenangan UPB Anda" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`PUT KIB ${jenis} error:`, error);
    return NextResponse.json({ error: "Gagal memperbarui data KIB" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ jenis: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWriteKib) {
    return NextResponse.json({ error: "Tidak memiliki izin menghapus data KIB" }, { status: 403 });
  }

  const { jenis } = await context.params;
  const cfg = ALLOWED_KIB[jenis.toLowerCase()];
  if (!cfg) return NextResponse.json({ error: "Jenis KIB tidak valid" }, { status: 400 });

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "ID wajib diisi" }, { status: 400 });

  try {
    const params: unknown[] = [id];
    const scope = buildUpbScope(session, "kd_upb", params);
    const whereSql = scope ? `id = $1 AND ${scope}` : `id = $1`;
    const res = await query(`DELETE FROM ${cfg.table} WHERE ${whereSql}`, params);
    if (res.rowCount === 0) {
      return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`DELETE KIB ${jenis} error:`, error);
    return NextResponse.json({ error: "Gagal menghapus data KIB" }, { status: 500 });
  }
}
