import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tahun = (searchParams.get("tahun") || "").trim();
  const kdUpb = (searchParams.get("kd_upb") || "").trim();
  const kdAset = (searchParams.get("kd_aset") || "").trim();

  try {
    const params: unknown[] = [];
    const where: string[] = [];
    const scope = buildUpbScope(session, "p.kd_upb", params, kdUpb);
    if (scope) where.push(scope);
    if (tahun && /^\d{4}$/.test(tahun)) {
      params.push(tahun);
      where.push(`TRIM(p.tahun) = $${params.length}`);
    }
    if (kdAset) {
      params.push(kdAset);
      where.push(`TRIM(p.kd_aset) = $${params.length}`);
    }
    const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [yearsRes, summaryRes, rowsRes] = await Promise.all([
      query<{ tahun: string }>(
        `SELECT DISTINCT TRIM(tahun) AS tahun FROM tbl_posting_penyusutan WHERE tahun IS NOT NULL ORDER BY tahun DESC`
      ),
      query<{
        nilai_perolehan: string;
        beban: string;
        akumulasi: string;
        nilai_buku: string;
      }>(
        `SELECT COALESCE(SUM(nilai_perolehan),0)::text AS nilai_perolehan,
                COALESCE(SUM(beban),0)::text AS beban,
                COALESCE(SUM(akumulasi),0)::text AS akumulasi,
                COALESCE(SUM(nilai_buku),0)::text AS nilai_buku
         FROM tbl_posting_penyusutan p ${wSql}`,
        params
      ),
      query(
        `SELECT p.tgl_posting, p.kd_upb, COALESCE(u.nm_upb, p.kd_upb) AS nm_upb,
                p.kd_aset, p.nm_aset, p.tahun, p.nilai_perolehan, p.beban,
                p.akumulasi, p.nilai_buku, p.pencatatan_ulang
         FROM tbl_posting_penyusutan p
         LEFT JOIN ms_upb u ON u.kd_upb = p.kd_upb
         ${wSql}
         ORDER BY p.tahun DESC, p.kd_upb ASC, p.kd_aset ASC
         LIMIT 500`,
        params
      ),
    ]);

    return NextResponse.json({
      availableYears: yearsRes.rows.map((r) => r.tahun),
      summary: {
        nilaiPerolehan: Number(summaryRes.rows[0]?.nilai_perolehan || 0),
        beban: Number(summaryRes.rows[0]?.beban || 0),
        akumulasi: Number(summaryRes.rows[0]?.akumulasi || 0),
        nilaiBuku: Number(summaryRes.rows[0]?.nilai_buku || 0),
      },
      rows: rowsRes.rows,
    });
  } catch (error) {
    console.error("GET penyusutan error:", error);
    return NextResponse.json({ error: "Gagal mengambil data penyusutan" }, { status: 500 });
  }
}
