import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { buildSkpdScope, getRoleCapability } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const jenis = searchParams.get("jenis") || "penerimaan"; // penerimaan | pengeluaran | stock_opname | saldo_awal | non_apbd | detail_terima | detail_keluar
  const noBukti = (searchParams.get("no_bukti") || "").trim();
  const tahun = (searchParams.get("tahun") || "").trim();
  const kdSkpd = (searchParams.get("kd_skpd") || "").trim();
  const q = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") || 25)));
  const offset = (page - 1) * limit;

  try {
    if (jenis === "detail_terima" && noBukti) {
      const { rows } = await query(
        `SELECT no_bukti, tgl_bukti, kd_rek5, nm_rek5, kd_barang, nm_barang, jumlah, nilai, total, merk, satuan
         FROM trdpenerimaan_brg WHERE no_bukti = $1 ORDER BY kd_barang`,
        [noBukti]
      );
      return NextResponse.json({ rows });
    }

    if (jenis === "detail_keluar" && noBukti) {
      const { rows } = await query(
        `SELECT no_bukti, kd_rek5, nm_rek5, kd_barang, nm_barang, jumlah, nilai, total, merk, satuan
         FROM trdpengeluaran_brg WHERE no_bukti = $1 ORDER BY kd_barang`,
        [noBukti]
      );
      return NextResponse.json({ rows });
    }

    const params: unknown[] = [];
    const where: string[] = [];

    if (jenis === "penerimaan") {
      const scope = buildSkpdScope(session, "kd_skpd", params, kdSkpd);
      if (scope) where.push(scope);
      if (tahun && /^\d{4}$/.test(tahun)) {
        params.push(tahun);
        where.push(`tahun = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        const idx = params.length;
        where.push(`(no_bukti ILIKE $${idx} OR ket ILIKE $${idx} OR nm_skpd ILIKE $${idx} OR rekanan ILIKE $${idx})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string; total_nilai: string }>(
          `SELECT COUNT(*)::text AS total, COALESCE(SUM(total), 0)::text AS total_nilai FROM trhpenerimaan_brg ${wSql}`,
          params
        ),
        query(
          `SELECT no_bukti, tgl_bukti, no_sp2d, ket, kd_skpd, kd_unit, nm_skpd, total,
                  kd_bku, rekanan, pptk, kpa, kode, tahun, username
           FROM trhpenerimaan_brg ${wSql}
           ORDER BY tgl_bukti DESC NULLS LAST, no_bukti DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({
        total: Number(cnt.rows[0]?.total || 0),
        totalNilai: Number(cnt.rows[0]?.total_nilai || 0),
        page,
        limit,
        rows: data.rows,
      });
    }

    if (jenis === "pengeluaran") {
      const scope = buildSkpdScope(session, "kd_skpd", params, kdSkpd);
      if (scope) where.push(scope);
      if (tahun && /^\d{4}$/.test(tahun)) {
        params.push(tahun);
        where.push(`tahun = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        const idx = params.length;
        where.push(`(no_bukti ILIKE $${idx} OR no_op ILIKE $${idx} OR ket ILIKE $${idx} OR nm_skpd ILIKE $${idx} OR penerima ILIKE $${idx})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string; total_nilai: string }>(
          `SELECT COUNT(*)::text AS total, COALESCE(SUM(total), 0)::text AS total_nilai FROM trhpengeluaran_brg ${wSql}`,
          params
        ),
        query(
          `SELECT no_op, tgl_op, no_bukti, tgl_bukti, ket, kd_skpd, nm_skpd, kd_upb, nm_upb,
                  total, kd_bku, penerima, pptk, kode, tahun, username
           FROM trhpengeluaran_brg ${wSql}
           ORDER BY tgl_bukti DESC NULLS LAST, no_bukti DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({
        total: Number(cnt.rows[0]?.total || 0),
        totalNilai: Number(cnt.rows[0]?.total_nilai || 0),
        page,
        limit,
        rows: data.rows,
      });
    }

    if (jenis === "stock_opname") {
      const scope = buildSkpdScope(session, "kd_skpd", params, kdSkpd);
      if (scope) where.push(scope);
      if (tahun && /^\d{4}$/.test(tahun)) {
        params.push(tahun);
        where.push(`TRIM(tahun) = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        const idx = params.length;
        where.push(`(no_bukti ILIKE $${idx} OR kd_barang ILIKE $${idx} OR nm_barang ILIKE $${idx} OR nm_skpd ILIKE $${idx})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string; total_nilai: string }>(
          `SELECT COUNT(*)::text AS total,
                  COALESCE(SUM(COALESCE(total_awal,0) + COALESCE(total_masuk,0) - COALESCE(total_keluar,0)), 0)::text AS total_nilai
           FROM tbl_stock_opname ${wSql}`,
          params
        ),
        query(
          `SELECT no_bukti, tgl_bukti, kd_skpd, nm_skpd, kd_upb, nm_upb, kd_barang, nm_barang,
                  jml_awal, jml_masuk, jml_keluar, total_awal, total_masuk, total_keluar,
                  satuan, harga_satuan, tahun
           FROM tbl_stock_opname ${wSql}
           ORDER BY tgl_bukti DESC NULLS LAST, no_bukti DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({
        total: Number(cnt.rows[0]?.total || 0),
        totalNilai: Number(cnt.rows[0]?.total_nilai || 0),
        page,
        limit,
        rows: data.rows,
      });
    }

    if (jenis === "saldo_awal") {
      const scope = buildSkpdScope(session, "kd_skpd", params, kdSkpd);
      if (scope) where.push(scope);
      if (tahun && /^\d{4}$/.test(tahun)) {
        params.push(tahun);
        where.push(`TRIM(tahun) = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        const idx = params.length;
        where.push(`(nomor ILIKE $${idx} OR kd_brg ILIKE $${idx} OR nm_brg ILIKE $${idx} OR keterangan ILIKE $${idx})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string; total_nilai: string }>(
          `SELECT COUNT(*)::text AS total, COALESCE(SUM(total), 0)::text AS total_nilai FROM saldo_persediaan ${wSql}`,
          params
        ),
        query(
          `SELECT nomor, tgl, kd_skpd, kd_brg, nm_brg, keterangan, jumlah, harga, total, satuan, kd_rek5, tahun
           FROM saldo_persediaan ${wSql}
           ORDER BY tgl DESC NULLS LAST
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({
        total: Number(cnt.rows[0]?.total || 0),
        totalNilai: Number(cnt.rows[0]?.total_nilai || 0),
        page,
        limit,
        rows: data.rows,
      });
    }

    if (jenis === "non_apbd") {
      const scope = buildSkpdScope(session, "kd_skpd", params, kdSkpd);
      if (scope) where.push(scope);
      if (q) {
        params.push(`%${q}%`);
        const idx = params.length;
        where.push(`(nomor ILIKE $${idx} OR no_bukti ILIKE $${idx} OR nm_brg ILIKE $${idx} OR keterangan ILIKE $${idx})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string; total_nilai: string }>(
          `SELECT COUNT(*)::text AS total, COALESCE(SUM(total), 0)::text AS total_nilai FROM non_apbd ${wSql}`,
          params
        ),
        query(
          `SELECT nomor, tgl, kd_skpd, kd_brg, nm_brg, keterangan, jumlah, harga, total, satuan, no_bukti, kd_bku
           FROM non_apbd ${wSql}
           ORDER BY tgl DESC NULLS LAST
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
      ]);
      return NextResponse.json({
        total: Number(cnt.rows[0]?.total || 0),
        totalNilai: Number(cnt.rows[0]?.total_nilai || 0),
        page,
        limit,
        rows: data.rows,
      });
    }

    return NextResponse.json({ error: "Jenis persediaan tidak valid" }, { status: 400 });
  } catch (error) {
    console.error("GET persediaan error:", error);
    return NextResponse.json({ error: "Gagal mengambil data persediaan" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWritePersediaan) {
    return NextResponse.json({ error: "Tidak memiliki izin input persediaan" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const jenis = String(body.jenis || "penerimaan");
    const kdSkpd = String(body.kd_skpd || session.kd_skpd || session.kd_unit || "").trim();
    const nmSkpd = String(body.nm_skpd || session.ket || "").trim();
    const tglBukti = String(body.tgl_bukti || new Date().toISOString().slice(0, 10));
    const tahun = tglBukti.slice(0, 4);
    const noBukti = String(body.no_bukti || "").trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (jenis === "penerimaan") {
      if (!noBukti) return NextResponse.json({ error: "Nomor bukti wajib diisi" }, { status: 400 });
      const total = items.reduce(
        (s: number, it: { jumlah?: number; nilai?: number }) =>
          s + Number(it.jumlah || 1) * Number(it.nilai || 0),
        0
      );
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO trhpenerimaan_brg
            (no_bukti, tgl_bukti, no_sp2d, ket, username, tgl_update, kd_skpd, kd_unit, nm_skpd,
             total, pay, kd_bku, reklas, rekanan, pptk, kpa, kode, tahun)
           VALUES ($1,$2,$3,$4,$5,NOW(),$6,$7,$8,$9,'',0,0,$10,$11,$12,1,$13)`,
          [
            noBukti,
            tglBukti,
            body.no_sp2d || "",
            body.ket || "",
            session.username,
            kdSkpd,
            session.kd_unit || kdSkpd,
            nmSkpd,
            total,
            body.rekanan || "",
            body.pptk || "",
            body.kpa || "",
            tahun,
          ]
        );
        for (const it of items) {
          const jml = Number(it.jumlah || 1);
          const harga = Number(it.nilai || 0);
          await client.query(
            `INSERT INTO trdpenerimaan_brg
              (no_bukti, tgl_bukti, kd_barang, nm_barang, jumlah, nilai, total, merk, satuan, kd_skpd)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
            [
              noBukti,
              tglBukti,
              it.kd_barang || "",
              it.nm_barang || "",
              jml,
              harga,
              jml * harga,
              it.merk || "",
              it.satuan || "Buah",
              kdSkpd,
            ]
          );
        }
      });
      return NextResponse.json({ ok: true, no_bukti: noBukti });
    }

    if (jenis === "pengeluaran") {
      if (!noBukti) return NextResponse.json({ error: "Nomor bukti wajib diisi" }, { status: 400 });
      const total = items.reduce(
        (s: number, it: { jumlah?: number; nilai?: number }) =>
          s + Number(it.jumlah || 1) * Number(it.nilai || 0),
        0
      );
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO trhpengeluaran_brg
            (no_op, tgl_op, no_bukti, tgl_bukti, ket, username, tgl_update, kd_skpd, nm_skpd,
             total, pay, kd_bku, pemeriksa, penerima, pptk, kd_upb, nm_upb, kode, tahun)
           VALUES ($1,$2,$3,$4,$5,$6,NOW(),$7,$8,$9,'',0,0,$10,$11,$12,$13,1,$14)`,
          [
            body.no_op || noBukti,
            tglBukti,
            noBukti,
            tglBukti,
            body.ket || "",
            session.username,
            kdSkpd,
            nmSkpd,
            total,
            body.penerima || "",
            body.pptk || "",
            session.kd_upb || kdSkpd,
            nmSkpd,
            tahun,
          ]
        );
        for (const it of items) {
          const jml = Number(it.jumlah || 1);
          const harga = Number(it.nilai || 0);
          await client.query(
            `INSERT INTO trdpengeluaran_brg
              (no_bukti, kd_barang, nm_barang, jumlah, nilai, total, merk, satuan)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [
              noBukti,
              it.kd_barang || "",
              it.nm_barang || "",
              jml,
              harga,
              jml * harga,
              it.merk || "",
              it.satuan || "Buah",
            ]
          );
        }
      });
      return NextResponse.json({ ok: true, no_bukti: noBukti });
    }

    return NextResponse.json({ error: "Jenis tidak didukung" }, { status: 400 });
  } catch (error) {
    console.error("POST persediaan error:", error);
    return NextResponse.json({ error: "Gagal menyimpan transaksi persediaan" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWritePersediaan && !cap.canVerifyMutasi) {
    return NextResponse.json({ error: "Tidak memiliki izin verifikasi persediaan" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const jenis = String(body.jenis || "penerimaan");
    const noBukti = String(body.no_bukti || "").trim();
    const kdBku = Number(body.kd_bku ?? 1);
    if (!noBukti) return NextResponse.json({ error: "no_bukti wajib diisi" }, { status: 400 });

    if (jenis === "penerimaan") {
      // Mirrors legacy trigger `tgr_verifikasi_persediaan` + `maping_posting_penerimaan` safely in PG!
      await withTransaction(async (client) => {
        await client.query(
          `UPDATE trhpenerimaan_brg SET kd_bku = $1, tgl_update = NOW() WHERE no_bukti = $2`,
          [kdBku, noBukti]
        );
        await client.query(`DELETE FROM tbl_stock_opname WHERE no_bukti = $1 AND jml_masuk > 0`, [noBukti]);
        if (kdBku === 1) {
          await client.query(
            `INSERT INTO tbl_stock_opname
              (no_bukti, tgl_bukti, kd_skpd, nm_skpd, kd_barang, nm_barang,
               jml_awal, jml_masuk, jml_keluar, total_awal, total_masuk, total_keluar,
               tahun, satuan, harga_satuan, kd_upb, nm_upb, kode)
             SELECT h.no_bukti, h.tgl_bukti, h.kd_skpd, h.nm_skpd, d.kd_barang, d.nm_barang,
                    0, COALESCE(d.jumlah, 0), 0, 0, COALESCE(d.total, 0), 0,
                    COALESCE(h.tahun, EXTRACT(YEAR FROM h.tgl_bukti)::text),
                    d.satuan, d.nilai, h.kd_unit, h.nm_skpd, 1
             FROM trhpenerimaan_brg h
             JOIN trdpenerimaan_brg d ON d.no_bukti = h.no_bukti
             WHERE h.no_bukti = $1`,
            [noBukti]
          );
        }
      });
      return NextResponse.json({ ok: true });
    }

    if (jenis === "pengeluaran") {
      await withTransaction(async (client) => {
        await client.query(
          `UPDATE trhpengeluaran_brg SET kd_bku = $1, tgl_update = NOW() WHERE no_bukti = $2`,
          [kdBku, noBukti]
        );
        await client.query(`DELETE FROM tbl_stock_opname WHERE no_bukti = $1 AND jml_keluar > 0`, [noBukti]);
        if (kdBku === 1) {
          await client.query(
            `INSERT INTO tbl_stock_opname
              (no_bukti, tgl_bukti, kd_skpd, nm_skpd, kd_barang, nm_barang,
               jml_awal, jml_masuk, jml_keluar, total_awal, total_masuk, total_keluar,
               tahun, satuan, harga_satuan, kd_upb, nm_upb, kode)
             SELECT h.no_bukti, h.tgl_bukti, h.kd_skpd, h.nm_skpd, d.kd_barang, d.nm_barang,
                    0, 0, COALESCE(d.jumlah, 0), 0, 0, COALESCE(d.total, 0),
                    COALESCE(h.tahun, EXTRACT(YEAR FROM h.tgl_bukti)::text),
                    d.satuan, d.nilai, h.kd_upb, h.nm_upb, 2
             FROM trhpengeluaran_brg h
             JOIN trdpengeluaran_brg d ON d.no_bukti = h.no_bukti
             WHERE h.no_bukti = $1`,
            [noBukti]
          );
        }
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Jenis tidak valid" }, { status: 400 });
  } catch (error) {
    console.error("PATCH persediaan error:", error);
    return NextResponse.json({ error: "Gagal memverifikasi persediaan" }, { status: 500 });
  }
}
