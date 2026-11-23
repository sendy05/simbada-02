import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildSkpdScope, buildUpbScope, getRoleCapability } from "@/lib/rbac";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const capability = getRoleCapability(session.id_grup);

    // KIB A-G summary (scoped by user level)
    const kibMeta = [
      { key: "a", code: "KIB A", label: "Tanah", table: "tbl_kib_a" },
      { key: "b", code: "KIB B", label: "Peralatan & Mesin", table: "tbl_kib_b" },
      { key: "c", code: "KIB C", label: "Gedung & Bangunan", table: "tbl_kib_c" },
      { key: "d", code: "KIB D", label: "Jalan, Irigasi & Jaringan", table: "tbl_kib_d" },
      { key: "e", code: "KIB E", label: "Aset Tetap Lainnya", table: "tbl_kib_e" },
      { key: "f", code: "KIB F", label: "Konstruksi Dalam Pengerjaan", table: "tbl_kib_f" },
      { key: "g", code: "KIB G", label: "Aset Tak Berwujud", table: "tbl_kib_g" },
    ];

    const kibStats = await Promise.all(
      kibMeta.map(async (k) => {
        const params: unknown[] = [];
        const whereParts = ["COALESCE(status, 0) IN (0, 1)"];
        const scope = buildUpbScope(session, "kd_upb", params);
        if (scope) whereParts.push(scope);
        const { rows } = await query<{ cnt: string; total: string }>(
          `SELECT COUNT(*)::text AS cnt, COALESCE(SUM(nilai), 0)::text AS total
           FROM ${k.table}
           WHERE ${whereParts.join(" AND ")}`,
          params
        );
        return {
          ...k,
          count: Number(rows[0]?.cnt || 0),
          total: Number(rows[0]?.total || 0),
        };
      })
    );

    // SPM Verification Queue Stats
    const spmParams: unknown[] = [];
    const spmWhere: string[] = [];
    const spmScope = buildSkpdScope(session, "kd_skpd", spmParams);
    if (spmScope) spmWhere.push(spmScope);
    const spmWhereSql = spmWhere.length ? `WHERE ${spmWhere.join(" AND ")}` : "";

    const [spmRes, modalRes, persediaanRes, mutasiRes, hapusRes, topSkpdRes, kondisiRes] =
      await Promise.all([
        query<{
          total: string;
          belum_staff: string;
          sudah_staff: string;
          sudah_kasi: string;
          koreksi: string;
          total_nilai: string;
        }>(
          `SELECT
             COUNT(*)::text AS total,
             COUNT(*) FILTER (WHERE user_staff IS NULL OR TRIM(user_staff) = '')::text AS belum_staff,
             COUNT(*) FILTER (WHERE user_staff IS NOT NULL AND TRIM(user_staff) <> '' AND (user_kasi IS NULL OR TRIM(user_kasi) = ''))::text AS sudah_staff,
             COUNT(*) FILTER (WHERE user_kasi IS NOT NULL AND TRIM(user_kasi) <> '')::text AS sudah_kasi,
             COUNT(*) FILTER (WHERE status = 'Koreksi')::text AS koreksi,
             COALESCE(SUM(nilai), 0)::text AS total_nilai
           FROM tbl_verifikasi_spm
           ${spmWhereSql}`,
          spmParams
        ),
        (async () => {
          const p: unknown[] = [];
          const w: string[] = [];
          const sc = buildSkpdScope(session, "kd_skpd", p);
          if (sc) w.push(sc);
          const wSql = w.length ? "WHERE " + w.join(" AND ") : "";
          const [hdr, det] = await Promise.all([
            query<{ cnt: string; verified: string }>(
              `SELECT COUNT(*)::text AS cnt,
                      COUNT(*) FILTER (WHERE kd_bku = 1)::text AS verified
               FROM trhpengadaan_modal ${wSql}`,
              p
            ),
            query<{ total: string }>(
              `SELECT COALESCE(SUM(total), 0)::text AS total FROM trdpengadaan_modal ${wSql}`,
              p
            ),
          ]);
          return {
            cnt: hdr.rows[0]?.cnt || "0",
            verified: hdr.rows[0]?.verified || "0",
            total: det.rows[0]?.total || "0",
          };
        })(),
        (async () => {
          const p: unknown[] = [];
          const w: string[] = [];
          const sc = buildSkpdScope(session, "kd_skpd", p);
          if (sc) w.push(sc);
          const wSql = w.length ? "WHERE " + w.join(" AND ") : "";
          const [hdr, det] = await Promise.all([
            query<{ penerimaan_cnt: string; unverified_cnt: string }>(
              `SELECT COUNT(*)::text AS penerimaan_cnt,
                      COUNT(*) FILTER (WHERE COALESCE(kd_bku, 0) = 0)::text AS unverified_cnt
               FROM trhpenerimaan_brg ${wSql}`,
              p
            ),
            query<{ penerimaan_val: string }>(
              `SELECT COALESCE(SUM(total), 0)::text AS penerimaan_val FROM trdpenerimaan_brg ${wSql}`,
              p
            ),
          ]);
          return {
            penerimaan_cnt: hdr.rows[0]?.penerimaan_cnt || "0",
            unverified_cnt: hdr.rows[0]?.unverified_cnt || "0",
            penerimaan_val: det.rows[0]?.penerimaan_val || "0",
          };
        })(),
        query<{ cnt: string; pending: string }>(
          `SELECT
             ((SELECT COUNT(*) FROM tbl_mutasi_a_head) +
              (SELECT COUNT(*) FROM tbl_mutasi_b_head) +
              (SELECT COUNT(*) FROM tbl_mutasi_c_head) +
              (SELECT COUNT(*) FROM tbl_mutasi_d_head) +
              (SELECT COUNT(*) FROM tbl_mutasi_e_head))::text AS cnt,
             ((SELECT COUNT(*) FROM tbl_mutasi_a_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_mutasi_b_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_mutasi_c_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_mutasi_d_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_mutasi_e_head WHERE COALESCE(status,0) = 0))::text AS pending`
        ),
        query<{ cnt: string; pending: string }>(
          `SELECT
             ((SELECT COUNT(*) FROM tbl_hapus_a_head) +
              (SELECT COUNT(*) FROM tbl_hapus_b_head) +
              (SELECT COUNT(*) FROM tbl_hapus_c_head) +
              (SELECT COUNT(*) FROM tbl_hapus_d_head) +
              (SELECT COUNT(*) FROM tbl_hapus_e_head) +
              (SELECT COUNT(*) FROM tbl_hapus_f_head))::text AS cnt,
             ((SELECT COUNT(*) FROM tbl_hapus_a_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_hapus_b_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_hapus_c_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_hapus_d_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_hapus_e_head WHERE COALESCE(status,0) = 0) +
              (SELECT COUNT(*) FROM tbl_hapus_f_head WHERE COALESCE(status,0) = 0))::text AS pending`
        ),
        // Top 8 SKPD from tbl_posting_kib (latest year) for ultra-fast executive chart
        query<{ kd_upb: string; nm_upb: string; total_nilai: string }>(
          `SELECT kd_upb, COALESCE(nm_upb, kd_upb) AS nm_upb,
                  (COALESCE(nilai_a,0)+COALESCE(nilai_b,0)+COALESCE(nilai_c,0)+COALESCE(nilai_d,0)+COALESCE(nilai_e,0)+COALESCE(nilai_f,0))::text AS total_nilai
           FROM tbl_posting_kib
           WHERE tahun = (SELECT MAX(tahun) FROM tbl_posting_kib)
           ORDER BY (COALESCE(nilai_a,0)+COALESCE(nilai_b,0)+COALESCE(nilai_c,0)+COALESCE(nilai_d,0)+COALESCE(nilai_e,0)+COALESCE(nilai_f,0)) DESC
           LIMIT 8`
        ),
        // Kondisi distribution on KIB B (448k rows, fast with scope)
        (async () => {
          const p: unknown[] = [];
          const w = ["COALESCE(status,0) IN (0,1)"];
          const sc = buildUpbScope(session, "kd_upb", p);
          if (sc) w.push(sc);
          const { rows } = await query<{ kondisi: string; cnt: string }>(
            `SELECT CASE
                      WHEN kondisi = 1 THEN 'Baik'
                      WHEN kondisi = 2 THEN 'Kurang Baik'
                      WHEN kondisi = 3 THEN 'Rusak Berat'
                      ELSE 'Lainnya'
                    END AS kondisi,
                    COUNT(*)::text AS cnt
             FROM tbl_kib_b
             WHERE ${w.join(" AND ")}
             GROUP BY 1`,
            p
          );
          return rows;
        })(),
      ]);

    const totalAsetNilai = kibStats.reduce((acc, k) => acc + k.total, 0);
    const totalAsetItem = kibStats.reduce((acc, k) => acc + k.count, 0);

    return NextResponse.json({
      user: session,
      capability,
      summary: {
        totalAsetNilai,
        totalAsetItem,
        pengadaanCount: Number(modalRes?.cnt || 0),
        pengadaanNilai: Number(modalRes?.total || 0),
        pengadaanVerified: Number(modalRes?.verified || 0),
        persediaanCount: Number(persediaanRes?.penerimaan_cnt || 0),
        persediaanNilai: Number(persediaanRes?.penerimaan_val || 0),
        persediaanUnverified: Number(persediaanRes?.unverified_cnt || 0),
        mutasiTotal: Number(mutasiRes.rows[0]?.cnt || 0),
        mutasiPending: Number(mutasiRes.rows[0]?.pending || 0),
        hapusTotal: Number(hapusRes.rows[0]?.cnt || 0),
        hapusPending: Number(hapusRes.rows[0]?.pending || 0),
      },
      spm: {
        total: Number(spmRes.rows[0]?.total || 0),
        belumStaff: Number(spmRes.rows[0]?.belum_staff || 0),
        sudahStaff: Number(spmRes.rows[0]?.sudah_staff || 0),
        sudahKasi: Number(spmRes.rows[0]?.sudah_kasi || 0),
        koreksi: Number(spmRes.rows[0]?.koreksi || 0),
        totalNilai: Number(spmRes.rows[0]?.total_nilai || 0),
      },
      kibStats,
      topSkpd: topSkpdRes.rows.map((r) => ({
        kd_upb: r.kd_upb,
        nm_upb: r.nm_upb,
        total: Number(r.total_nilai || 0),
      })),
      kondisiKibB: kondisiRes.map((r) => ({
        name: r.kondisi,
        value: Number(r.cnt || 0),
      })),
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { error: "Gagal memuat ringkasan dashboard" },
      { status: 500 }
    );
  }
}
