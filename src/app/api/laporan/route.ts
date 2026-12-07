import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildSkpdScope, buildUpbScope } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const jenis = searchParams.get("jenis") || "rekap_perskpd";
  const kdUpb = (searchParams.get("kd_upb") || "").trim();
  const kdSkpd = (searchParams.get("kd_skpd") || "").trim();
  const tahun = (searchParams.get("tahun") || session.tahun || "2026").trim();
  const subJenis = (searchParams.get("sub") || "semua").trim(); // untuk perencanaan: semua | rkbmd | rkpbmd
  const kib = (searchParams.get("kib") || "b").toLowerCase();

  const hasValidYear = /^\d{4}$/.test(tahun);

  try {
    // Load Penandatangan (tbl_ttd) for print header/footer
    const ttdParams: unknown[] = [];
    const ttdScope = buildUpbScope(session, "kd_upb", ttdParams, kdUpb);
    const ttdRes = await query(
      `SELECT id, kd_upb, nip, nama, jabatan, pangkat, kode
       FROM tbl_ttd
       ${ttdScope ? "WHERE " + ttdScope : ""}
       ORDER BY id ASC LIMIT 4`,
      ttdParams
    );

    // 1. Laporan Perencanaan (C03 — RKBMD & RKPBMD)
    if (jenis === "perencanaan") {
      const p: unknown[] = [];
      const wRkbmd: string[] = [];
      const wRkpbmd: string[] = [];

      const scope = buildUpbScope(session, "r.kd_upb", p, kdUpb);
      if (scope) {
        wRkbmd.push(scope);
        wRkpbmd.push(scope);
      }

      if (hasValidYear) {
        p.push(`${tahun}-01-01`, `${tahun}-12-31`);
        const dateCond = `r.tgl BETWEEN $${p.length - 1}::date AND $${p.length}::date`;
        wRkbmd.push(dateCond);
        wRkpbmd.push(dateCond);
      }

      const w1 = wRkbmd.length ? `WHERE ${wRkbmd.join(" AND ")}` : "";
      const w2 = wRkpbmd.length ? `WHERE ${wRkpbmd.join(" AND ")}` : "";

      const rkbmdQuery = `
        SELECT 'RKBMD'::text AS jenis_rencana, r.id, r.tgl,
               EXTRACT(YEAR FROM r.tgl)::int AS tahun,
               r.kd_upb, COALESCE(u.nm_upb, r.kd_upb) AS nm_upb,
               r.kd_barang, r.nm_barang, r.nm_kegiatan, r.merk,
               COALESCE(r.jumlah, 0) AS jumlah, r.satuan,
               COALESCE(r.harga, 0) AS harga,
               (COALESCE(r.jumlah, 0) * COALESCE(r.harga, 0)) AS total,
               r.keterangan
        FROM tbl_rkbmd r
        LEFT JOIN ms_upb u ON u.kd_upb = r.kd_upb
        ${w1}
      `;

      const rkpbmdQuery = `
        SELECT 'RKPBMD'::text AS jenis_rencana, r.id, r.tgl,
               EXTRACT(YEAR FROM r.tgl)::int AS tahun,
               r.kd_upb, COALESCE(u.nm_upb, r.kd_upb) AS nm_upb,
               r.kd_barang, r.nm_barang, r.nm_kegiatan, r.merk,
               COALESCE(r.jumlah, 0) AS jumlah, r.satuan,
               COALESCE(r.harga, 0) AS harga,
               (COALESCE(r.jumlah, 0) * COALESCE(r.harga, 0)) AS total,
               r.keterangan
        FROM tbl_rkpbmd r
        LEFT JOIN ms_upb u ON u.kd_upb = r.kd_upb
        ${w2}
      `;

      const sql =
        subJenis === "rkbmd"
          ? `${rkbmdQuery} ORDER BY r.tgl DESC NULLS LAST, r.id DESC LIMIT 300`
          : subJenis === "rkpbmd"
          ? `${rkpbmdQuery} ORDER BY r.tgl DESC NULLS LAST, r.id DESC LIMIT 300`
          : `SELECT * FROM (${rkbmdQuery} UNION ALL ${rkpbmdQuery}) AS combined ORDER BY tgl DESC NULLS LAST, id DESC LIMIT 300`;

      const { rows } = await query(sql, p);
      return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
    }

    // 2. Rekapitulasi Aset / Per SKPD / Rekon Neraca / E-BMD
    if (
      jenis === "rekap_perskpd" ||
      jenis === "rekap_aset" ||
      jenis === "rekon_neraca" ||
      jenis === "ebmd" ||
      jenis === "ebmd_semester" ||
      jenis === "rekon_bulanan" ||
      jenis === "rekon_semester" ||
      jenis === "rekap_bulanan"
    ) {
      const p: unknown[] = [];
      const w: string[] = [];
      const scope = buildUpbScope(session, "kd_upb", p, kdUpb);
      if (scope) w.push(scope);
      if (hasValidYear) {
        p.push(tahun);
        w.push(`TRIM(tahun) = $${p.length}`);
      }
      const { rows } = await query(
        `SELECT kd_upb, COALESCE(nm_upb, kd_upb) AS nm_upb,
                COALESCE(nilai_a, 0) AS nilai_a,
                COALESCE(nilai_b, 0) AS nilai_b,
                COALESCE(nilai_c, 0) AS nilai_c,
                COALESCE(nilai_d, 0) AS nilai_d,
                COALESCE(nilai_e, 0) AS nilai_e,
                COALESCE(nilai_f, 0) AS nilai_f,
                (COALESCE(nilai_a,0)+COALESCE(nilai_b,0)+COALESCE(nilai_c,0)+COALESCE(nilai_d,0)+COALESCE(nilai_e,0)+COALESCE(nilai_f,0)) AS total,
                tahun
         FROM tbl_posting_kib
         ${w.length ? "WHERE " + w.join(" AND ") : ""}
         ORDER BY tahun DESC, kd_upb ASC`,
        p
      );

      // If tbl_posting_kib has no snapshot for the selected year (e.g. 2021-2026),
      // dynamically aggregate live active KIB A-F per Unit/UPB up to that year!
      if (rows.length === 0 && hasValidYear) {
        const lp: unknown[] = [`${tahun}-12-31`];
        const upbScope = buildUpbScope(session, "kd_upb", lp, kdUpb);
        const extra = upbScope ? `AND ${upbScope}` : "";
        const liveRes = await query(
          `WITH all_kib AS (
             SELECT SUBSTRING(kd_upb, 1, 10) AS kd_unit, nilai, 'a' AS k FROM tbl_kib_a WHERE COALESCE(status,0) IN (0,1) AND (tgl_perolehan IS NULL OR tgl_perolehan <= $1::date) ${extra}
             UNION ALL
             SELECT SUBSTRING(kd_upb, 1, 10), nilai, 'b' FROM tbl_kib_b WHERE COALESCE(status,0) IN (0,1) AND (tgl_perolehan IS NULL OR tgl_perolehan <= $1::date) ${extra}
             UNION ALL
             SELECT SUBSTRING(kd_upb, 1, 10), nilai, 'c' FROM tbl_kib_c WHERE COALESCE(status,0) IN (0,1) AND (tgl_perolehan IS NULL OR tgl_perolehan <= $1::date) ${extra}
             UNION ALL
             SELECT SUBSTRING(kd_upb, 1, 10), nilai, 'd' FROM tbl_kib_d WHERE COALESCE(status,0) IN (0,1) AND (tgl_perolehan IS NULL OR tgl_perolehan <= $1::date) ${extra}
             UNION ALL
             SELECT SUBSTRING(kd_upb, 1, 10), nilai, 'e' FROM tbl_kib_e WHERE COALESCE(status,0) IN (0,1) AND (tgl_perolehan IS NULL OR tgl_perolehan <= $1::date) ${extra}
             UNION ALL
             SELECT SUBSTRING(kd_upb, 1, 10), nilai, 'f' FROM tbl_kib_f WHERE COALESCE(status,0) IN (0,1) AND (tgl_perolehan IS NULL OR tgl_perolehan <= $1::date) ${extra}
           )
           SELECT a.kd_unit AS kd_upb,
                  COALESCE(u.nm_unit, a.kd_unit) AS nm_upb,
                  COALESCE(SUM(CASE WHEN a.k='a' THEN a.nilai ELSE 0 END), 0) AS nilai_a,
                  COALESCE(SUM(CASE WHEN a.k='b' THEN a.nilai ELSE 0 END), 0) AS nilai_b,
                  COALESCE(SUM(CASE WHEN a.k='c' THEN a.nilai ELSE 0 END), 0) AS nilai_c,
                  COALESCE(SUM(CASE WHEN a.k='d' THEN a.nilai ELSE 0 END), 0) AS nilai_d,
                  COALESCE(SUM(CASE WHEN a.k='e' THEN a.nilai ELSE 0 END), 0) AS nilai_e,
                  COALESCE(SUM(CASE WHEN a.k='f' THEN a.nilai ELSE 0 END), 0) AS nilai_f,
                  COALESCE(SUM(a.nilai), 0) AS total,
                  '${tahun}'::text AS tahun
           FROM all_kib a
           LEFT JOIN ms_unit u ON u.kd_unit = a.kd_unit
           GROUP BY a.kd_unit, u.nm_unit
           ORDER BY total DESC`,
          lp
        );
        return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows: liveRes.rows });
      }

      return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
    }

    // 3. Rekapitulasi Persediaan
    if (jenis === "rekap_persediaan" || jenis === "persediaan" || jenis === "kartu_barang") {
      const p: unknown[] = [];
      const w: string[] = [];
      const scope = buildSkpdScope(session, "kd_skpd", p, kdSkpd);
      if (scope) w.push(scope);
      if (hasValidYear) {
        p.push(tahun);
        w.push(`TRIM(tahun) = $${p.length}`);
      }
      const wSql = w.length ? `WHERE ${w.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT kd_skpd, COALESCE(MAX(nm_skpd), kd_skpd) AS nm_skpd,
                COUNT(DISTINCT kd_barang) AS jenis_barang,
                COALESCE(SUM(total_awal), 0) AS saldo_awal,
                COALESCE(SUM(total_masuk), 0) AS nilai_masuk,
                COALESCE(SUM(total_keluar), 0) AS nilai_keluar,
                COALESCE(SUM(COALESCE(total_awal,0) + COALESCE(total_masuk,0) - COALESCE(total_keluar,0)), 0) AS saldo_akhir
         FROM tbl_stock_opname
         ${wSql}
         GROUP BY kd_skpd
         ORDER BY saldo_akhir DESC
         LIMIT 200`,
        p
      );
      return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
    }

    // 4. KIB / Buku Inventaris / KIR
    if (jenis === "kib" || jenis === "bi" || jenis === "kir") {
      const valid = ["a", "b", "c", "d", "e", "f", "g"];
      const safe = valid.includes(kib) ? kib : "b";
      const p: unknown[] = [];
      const w = ["COALESCE(k.status, 0) IN (0, 1)"];
      const scope = buildUpbScope(session, "k.kd_upb", p, kdUpb);
      if (scope) w.push(scope);
      if (hasValidYear) {
        p.push(`${tahun}-01-01`, `${tahun}-12-31`);
        w.push(`k.tgl_perolehan BETWEEN $${p.length - 1}::date AND $${p.length}::date`);
      }
      const { rows } = await query(
        `SELECT k.id, k.no_register, k.kd_upb, COALESCE(u.nm_upb, k.kd_upb) AS nm_upb,
                k.kd_aset5, k.kd_aset108, k.nm_barang, k.tgl_perolehan, k.asal_usul,
                k.nilai, k.keterangan
         FROM tbl_kib_${safe} k
         LEFT JOIN ms_upb u ON u.kd_upb = k.kd_upb
         WHERE ${w.join(" AND ")}
         ORDER BY k.kd_upb, k.kd_aset5, k.no_register
         LIMIT 250`,
        p
      );
      return NextResponse.json({ jenis, kib: safe, tahun, ttd: ttdRes.rows, rows });
    }

    // 5. Laporan Pengadaan Belanja Modal (summed accurately from detail trdpengadaan_modal)
    if (jenis === "pengadaan") {
      const p: unknown[] = [];
      const w: string[] = [];
      const scope = buildSkpdScope(session, "h.kd_skpd", p, kdSkpd);
      if (scope) w.push(scope);
      if (hasValidYear) {
        p.push(`${tahun}-01-01`, `${tahun}-12-31`);
        w.push(`h.tgl_bukti BETWEEN $${p.length - 1}::date AND $${p.length}::date`);
      }
      const wSql = w.length ? `WHERE ${w.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT h.kd_skpd, COALESCE(MAX(h.nm_skpd), h.kd_skpd) AS nm_skpd,
                COUNT(DISTINCT h.no_bukti) AS jml_transaksi,
                COUNT(DISTINCT h.no_bukti) FILTER (WHERE h.kd_bku = 1) AS terverifikasi,
                COALESCE(SUM(d.total), 0) AS total_nilai
         FROM trhpengadaan_modal h
         LEFT JOIN trdpengadaan_modal d ON d.no_bukti = h.no_bukti
         ${wSql}
         GROUP BY h.kd_skpd
         ORDER BY total_nilai DESC`,
        p
      );
      return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
    }

    // 6. Laporan Mutasi (DMB / RMB)
    if (jenis === "dmb" || jenis === "rmb") {
      const p: unknown[] = [];
      const w: string[] = [];
      if (hasValidYear) {
        p.push(`${tahun}-01-01`, `${tahun}-12-31`);
        w.push(`tgl_mutasi BETWEEN $${p.length - 1}::date AND $${p.length}::date`);
      }
      const wSql = w.length ? `WHERE ${w.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT 'KIB B'::text AS kib, no_mutasi, tgl_mutasi, kd_upb_lama, kd_upb_baru, COALESCE(nm_upb_baru, kd_upb_baru) AS nm_upb_baru, status, keterangan
         FROM tbl_mutasi_b_head ${wSql}
         UNION ALL
         SELECT 'KIB C'::text, no_mutasi, tgl_mutasi, kd_upb_lama, kd_upb_baru, COALESCE(nm_upb_baru, kd_upb_baru), status, keterangan
         FROM tbl_mutasi_c_head ${wSql}
         UNION ALL
         SELECT 'KIB D'::text, no_mutasi, tgl_mutasi, kd_upb_lama, kd_upb_baru, COALESCE(nm_upb_baru, kd_upb_baru), status, keterangan
         FROM tbl_mutasi_d_head ${wSql}
         ORDER BY tgl_mutasi DESC NULLS LAST
         LIMIT 250`,
        p
      );
      return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
    }

    // 7. Aset Lainnya (filtered by tahun!)
    const p: unknown[] = [];
    const w: string[] = [];
    const scope = buildUpbScope(session, "kd_upb", p, kdUpb);
    if (scope) w.push(scope);
    if (hasValidYear) {
      p.push(tahun);
      w.push(`TRIM(tahun) = $${p.length}`);
    }
    const { rows } = await query(
      `SELECT kd_upb, COALESCE(nm_upb, kd_upb) AS nm_upb,
              COALESCE(nilai_a,0) AS nilai_a, COALESCE(nilai_b,0) AS nilai_b,
              COALESCE(nilai_c,0) AS nilai_c, COALESCE(nilai_d,0) AS nilai_d,
              COALESCE(nilai_e,0) AS nilai_e, COALESCE(nilai_f,0) AS nilai_f,
              (COALESCE(nilai_a,0)+COALESCE(nilai_b,0)+COALESCE(nilai_c,0)+COALESCE(nilai_d,0)+COALESCE(nilai_e,0)+COALESCE(nilai_f,0)) AS total,
              tahun
       FROM tbl_posting_kib_lainya
       ${w.length ? "WHERE " + w.join(" AND ") : ""}
       ORDER BY tahun DESC, kd_upb ASC`,
      p
    );
    return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
  } catch (error) {
    console.error("GET laporan error:", error);
    return NextResponse.json({ error: "Gagal menyusun laporan" }, { status: 500 });
  }
}
