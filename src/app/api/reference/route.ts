import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "units";
  const q = (searchParams.get("q") || "").trim();

  try {
    if (type === "bidang") {
      const params: unknown[] = [];
      const where: string[] = [];
      if (session.level !== "1" && session.kd_unit) {
        const parts = session.kd_unit.split(".");
        if (parts.length >= 3) {
          params.push(parts[2]);
          where.push(`kd_bidang = $${params.length}`);
        }
      }
      const { rows } = await query(
        `SELECT kd_bidang, TRIM(nm_bidang) AS nm_bidang
         FROM ms_bidang
         ${where.length ? "WHERE " + where.join(" AND ") : ""}
         ORDER BY kd_bidang ASC`,
        params
      );
      return NextResponse.json({ data: rows });
    }

    if (type === "units") {
      const params: unknown[] = [];
      const where: string[] = [];
      if (session.level !== "1" && session.kd_unit) {
        params.push(session.kd_unit);
        where.push(`kd_unit = $${params.length}`);
      }
      const kdBidang = searchParams.get("kd_bidang");
      if (kdBidang) {
        params.push(kdBidang);
        where.push(`kd_bidang = $${params.length}`);
      }
      const { rows } = await query(
        `SELECT kd_bidang, kd_unit, TRIM(nm_unit) AS nm_unit, kd_skpd, kd_skpd_baru, alamat
         FROM ms_unit
         ${where.length ? "WHERE " + where.join(" AND ") : ""}
         ORDER BY kd_unit ASC`,
        params
      );
      return NextResponse.json({ data: rows });
    }

    if (type === "sub_units") {
      const params: unknown[] = [];
      const where: string[] = [];
      if (session.level === "4" && session.kd_sub) {
        params.push(session.kd_sub);
        where.push(`kd_sub = $${params.length}`);
      } else if (session.level === "3" && session.kd_sub) {
        params.push(session.kd_sub);
        where.push(`kd_sub = $${params.length}`);
      } else if (session.level === "2" && session.kd_unit) {
        params.push(session.kd_unit);
        where.push(`kd_unit = $${params.length}`);
      }
      const kdUnit = searchParams.get("kd_unit");
      if (kdUnit) {
        params.push(kdUnit);
        where.push(`kd_unit = $${params.length}`);
      }
      const { rows } = await query(
        `SELECT kd_bidang, kd_unit, kd_sub, TRIM(nm_sub_unit) AS nm_sub_unit, kd_skpd
         FROM ms_sub_unit
         ${where.length ? "WHERE " + where.join(" AND ") : ""}
         ORDER BY kd_sub ASC`,
        params
      );
      return NextResponse.json({ data: rows });
    }

    if (type === "upbs") {
      const params: unknown[] = [];
      const where: string[] = [];
      if (session.level === "4" && session.kd_upb) {
        params.push(session.kd_upb);
        where.push(`kd_upb = $${params.length}`);
      } else if (session.level === "3" && session.kd_sub) {
        params.push(`${session.kd_sub}%`);
        where.push(`kd_upb LIKE $${params.length}`);
      } else if (session.level === "2" && session.kd_unit) {
        params.push(`${session.kd_unit}%`);
        where.push(`kd_upb LIKE $${params.length}`);
      }
      const kdSub = searchParams.get("kd_sub");
      if (kdSub) {
        params.push(kdSub);
        where.push(`kd_sub = $${params.length}`);
      }
      const kdUnit = searchParams.get("kd_unit");
      if (kdUnit) {
        params.push(`${kdUnit}%`);
        where.push(`kd_upb LIKE $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_upb ILIKE $${params.length} OR nm_upb ILIKE $${params.length})`);
      }
      const { rows } = await query(
        `SELECT kd_upb, TRIM(nm_upb) AS nm_upb, kd_unit, kd_sub, kd_bidang, kd_skpd
         FROM ms_upb
         ${where.length ? "WHERE " + where.join(" AND ") : ""}
         ORDER BY kd_upb ASC
         LIMIT 200`,
        params
      );
      return NextResponse.json({ data: rows });
    }

    if (type === "rkbmd_years") {
      const { rows } = await query<{ thn: number }>(
        `SELECT DISTINCT EXTRACT(YEAR FROM tgl)::int AS thn
         FROM tbl_rkbmd
         WHERE tgl IS NOT NULL
         ORDER BY thn DESC`
      );
      return NextResponse.json({ data: rows.map((r) => String(r.thn)) });
    }

    if (type === "rkpbmd_years") {
      const { rows } = await query<{ thn: number }>(
        `SELECT DISTINCT EXTRACT(YEAR FROM tgl)::int AS thn
         FROM tbl_rkpbmd
         WHERE tgl IS NOT NULL
         ORDER BY thn DESC`
      );
      return NextResponse.json({ data: rows.map((r) => String(r.thn)) });
    }

    if (type === "ruangan") {
      const params: unknown[] = [];
      const where: string[] = [];
      const kdUpb = searchParams.get("kd_upb") || (session.level === "4" ? session.kd_upb : "");
      if (kdUpb) {
        params.push(`${kdUpb}%`);
        where.push(`kd_upb LIKE $${params.length}`);
      } else if (session.level === "2" && session.kd_unit) {
        params.push(`${session.kd_unit}%`);
        where.push(`kd_upb LIKE $${params.length}`);
      }
      const { rows } = await query(
        `SELECT kd_upb, kd_ruangan, nm_ruangan, penanggungjawab, nip_penanggungjawab
         FROM ms_ruangan
         ${where.length ? "WHERE " + where.join(" AND ") : ""}
         ORDER BY kd_upb, kd_ruangan
         LIMIT 200`,
        params
      );
      return NextResponse.json({ data: rows });
    }

    if (type === "akun5") {
      const params: unknown[] = [];
      const where: string[] = [];
      const gol = searchParams.get("gol");
      if (gol) {
        params.push(gol);
        where.push(`kd_aset1 = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        where.push(`(kd_aset5 ILIKE $${params.length} OR nm_aset5 ILIKE $${params.length} OR kd_aset108 ILIKE $${params.length})`);
      }
      const { rows } = await query(
        `SELECT kd_aset1, kd_aset2, kd_aset3, kd_aset4, kd_aset5, nm_aset5, kd_aset108, kd_rek6
         FROM ms_akun5
         ${where.length ? "WHERE " + where.join(" AND ") : ""}
         ORDER BY kd_aset5 ASC
         LIMIT 100`,
        params
      );
      return NextResponse.json({ data: rows });
    }

    if (type === "groups") {
      const { rows } = await query(
        `SELECT id_grup, nm_grup FROM admin_grup ORDER BY id_grup ASC`
      );
      return NextResponse.json({ data: rows });
    }

    return NextResponse.json({ data: [] });
  } catch (error) {
    console.error("Reference API error:", error);
    return NextResponse.json({ error: "Gagal memuat data referensi" }, { status: 500 });
  }
}
