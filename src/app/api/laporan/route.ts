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
  const kib = (searchParams.get("kib") || "b").toLowerCase();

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

    if (jenis === "rekap_perskpd" || jenis === "rekap_aset" || jenis === "rekon_neraca" || jenis === "ebmd" || jenis === "ebmd_semester" || jenis === "rekon_bulanan" || jenis === "rekon_semester" || jenis === "rekap_bulanan") {
      const p: unknown[] = [];
      const w: string[] = [];
      const scope = buildUpbScope(session, "kd_upb", p, kdUpb);
      if (scope) w.push(scope);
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
      return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
    }

    if (jenis === "rekap_persediaan" || jenis === "persediaan" || jenis === "kartu_barang") {
      const p: unknown[] = [];
      const w: string[] = [];
      const scope = buildSkpdScope(session, "kd_skpd", p, kdSkpd);
      if (scope) w.push(scope);
      if (tahun && /^\d{4}$/.test(tahun)) {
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

    if (jenis === "kib" || jenis === "bi" || jenis === "kir") {
      const valid = ["a", "b", "c", "d", "e", "f", "g"];
      const safe = valid.includes(kib) ? kib : "b";
      const p: unknown[] = [];
      const w = ["COALESCE(k.status, 0) IN (0, 1)"];
      const scope = buildUpbScope(session, "k.kd_upb", p, kdUpb);
      if (scope) w.push(scope);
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

    if (jenis === "pengadaan") {
      const p: unknown[] = [];
      const w: string[] = [];
      const scope = buildSkpdScope(session, "kd_skpd", p, kdSkpd);
      if (scope) w.push(scope);
      if (tahun && /^\d{4}$/.test(tahun)) {
        p.push(`${tahun}-01-01`, `${tahun}-12-31`);
        w.push(`tgl_bukti BETWEEN $${p.length - 1}::date AND $${p.length}::date`);
      }
      const wSql = w.length ? `WHERE ${w.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT kd_skpd, COALESCE(MAX(nm_skpd), kd_skpd) AS nm_skpd,
                COUNT(*) AS jml_transaksi,
                COUNT(*) FILTER (WHERE kd_bku = 1) AS terverifikasi,
                COALESCE(SUM(total), 0) AS total_nilai
         FROM trhpengadaan_modal
         ${wSql}
         GROUP BY kd_skpd
         ORDER BY total_nilai DESC`,
        p
      );
      return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
    }

    // Default fallback: DMB / RMB / Perencanaan / Aset Lainnya
    const { rows } = await query(
      `SELECT kd_upb, COALESCE(nm_upb, kd_upb) AS nm_upb,
              COALESCE(nilai_a,0) AS nilai_a, COALESCE(nilai_b,0) AS nilai_b,
              COALESCE(nilai_c,0) AS nilai_c, COALESCE(nilai_d,0) AS nilai_d,
              COALESCE(nilai_e,0) AS nilai_e, COALESCE(nilai_f,0) AS nilai_f,
              (COALESCE(nilai_a,0)+COALESCE(nilai_b,0)+COALESCE(nilai_c,0)+COALESCE(nilai_d,0)+COALESCE(nilai_e,0)+COALESCE(nilai_f,0)) AS total,
              tahun
       FROM tbl_posting_kib_lainya
       ORDER BY tahun DESC, kd_upb ASC`
    );
    return NextResponse.json({ jenis, tahun, ttd: ttdRes.rows, rows });
  } catch (error) {
    console.error("GET laporan error:", error);
    return NextResponse.json({ error: "Gagal menyusun laporan" }, { status: 500 });
  }
}
