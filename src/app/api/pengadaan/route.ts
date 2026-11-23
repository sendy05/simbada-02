import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { buildSkpdScope, getRoleCapability } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "modal"; // modal | daftar | detail
  const noBukti = (searchParams.get("no_bukti") || "").trim();
  const tahun = (searchParams.get("tahun") || "").trim();
  const kdSkpd = (searchParams.get("kd_skpd") || "").trim();
  const q = (searchParams.get("q") || "").trim();
  const statusBku = (searchParams.get("kd_bku") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") || 25)));
  const offset = (page - 1) * limit;

  try {
    if (mode === "detail" && noBukti) {
      const { rows } = await query(
        `SELECT no_bukti, tgl_bukti, no_sp2d, kd_kegiatan, nm_kegiatan, kd_rek5, nm_rek5,
                kd_barang, nm_barang, jumlah, nilai, total, sumdan, merk, satuan, paket, status
         FROM trdpengadaan_modal
         WHERE no_bukti = $1
         ORDER BY kd_barang ASC`,
        [noBukti]
      );
      return NextResponse.json({ rows });
    }

    if (mode === "daftar") {
      const params: unknown[] = [];
      const where: string[] = [];
      const scope = buildSkpdScope(session, "kd_skpd", params, kdSkpd);
      if (scope) where.push(scope);
      if (tahun && /^\d{4}$/.test(tahun)) {
        params.push(`${tahun}-01-01`, `${tahun}-12-31`);
        where.push(`tgl_bukti BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
      }
      if (q) {
        params.push(`%${q}%`);
        where.push(`(no_bukti ILIKE $${params.length} OR keterangan ILIKE $${params.length} OR nm_skpd ILIKE $${params.length})`);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [cnt, data] = await Promise.all([
        query<{ total: string; total_nilai: string }>(
          `SELECT COUNT(*)::text AS total, COALESCE(SUM(total), 0)::text AS total_nilai FROM tbl_pengadaan ${whereSql}`,
          params
        ),
        query(
          `SELECT no_bukti, tgl_bukti, keterangan, total, status, kd_skpd, kd_unit, nm_skpd,
                  kd_kegiatan, kd_rek5, nm_rek5, "user" AS updated_by, tgl_update
           FROM tbl_pengadaan ${whereSql}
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

    // Belanja Modal (trhpengadaan_modal)
    const params: unknown[] = [];
    const where: string[] = [];
    const scope = buildSkpdScope(session, "kd_skpd", params, kdSkpd);
    if (scope) where.push(scope);
    if (tahun && /^\d{4}$/.test(tahun)) {
      params.push(`${tahun}-01-01`, `${tahun}-12-31`);
      where.push(`tgl_bukti BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
    }
    if (statusBku === "1" || statusBku === "0") {
      params.push(Number(statusBku));
      where.push(`COALESCE(kd_bku, 0) = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      where.push(
        `(no_bukti ILIKE $${idx} OR no_sp2d ILIKE $${idx} OR ket ILIKE $${idx} OR nm_skpd ILIKE $${idx} OR rekanan ILIKE $${idx})`
      );
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const [cnt, data] = await Promise.all([
      query<{ total: string; total_nilai: string }>(
        `SELECT COUNT(*)::text AS total, COALESCE(SUM(total), 0)::text AS total_nilai FROM trhpengadaan_modal ${whereSql}`,
        params
      ),
      query(
        `SELECT no_kas, tgl_kas, no_bukti, tgl_bukti, no_sp2d, ket, username, tgl_update,
                kd_skpd, kd_unit, nm_skpd, total, kd_bku, pemeriksa, cair, rekanan,
                pptk, kpa, kode, jns_belanja, reklas
         FROM trhpengadaan_modal ${whereSql}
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
  } catch (error) {
    console.error("GET pengadaan error:", error);
    return NextResponse.json({ error: "Gagal memuat data pengadaan" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canWritePengadaan) {
    return NextResponse.json({ error: "Tidak memiliki izin menambah pengadaan" }, { status: 403 });
  }

  try {
    const body = await request.json();

    // One-click "Simpan ke KIB" (mirrors live SIMBADA `modal&aksi=kirim_kib`)
    if (body.action === "kirim_kib") {
      const noBukti = String(body.no_bukti || "").trim();
      const kdUpb = String(body.kd_upb || session.kd_upb || "").trim();
      if (!noBukti) {
        return NextResponse.json({ error: "Nomor bukti pengadaan wajib diisi" }, { status: 400 });
      }

      const { rows: details } = await query<{
        kd_barang: string;
        nm_barang: string;
        tgl_bukti: string;
        jumlah: string;
        nilai: string;
        merk: string;
        kd_skpd: string;
      }>(
        `SELECT kd_barang, nm_barang, tgl_bukti, jumlah, nilai, merk, kd_skpd
         FROM trdpengadaan_modal WHERE no_bukti = $1`,
        [noBukti]
      );

      if (details.length === 0) {
        return NextResponse.json(
          { error: "Tidak ada rincian barang untuk dikirim ke KIB" },
          { status: 400 }
        );
      }

      let inserted = 0;
      await withTransaction(async (client) => {
        for (const it of details) {
          const code = (it.kd_barang || "").trim();
          let kib = "b";
          if (code.startsWith("1.3.1")) kib = "a";
          else if (code.startsWith("1.3.2")) kib = "b";
          else if (code.startsWith("1.3.3")) kib = "c";
          else if (code.startsWith("1.3.4")) kib = "d";
          else if (code.startsWith("1.3.5")) kib = "e";
          else if (code.startsWith("1.3.6")) kib = "f";
          else if (code.startsWith("1.5.3")) kib = "g";

          const targetUpb = kdUpb || it.kd_skpd || session.kd_upb || "";
          const qty = Math.max(1, Math.min(50, Math.round(Number(it.jumlah || 1))));
          const harga = Number(it.nilai || 0);
          const tgl = it.tgl_bukti || new Date().toISOString().slice(0, 10);

          for (let qIdx = 0; qIdx < qty; qIdx++) {
            const regRes = await client.query<{ next_reg: string }>(
              `SELECT (COALESCE(MAX(no_register), 0) + 1)::text AS next_reg FROM tbl_kib_${kib} WHERE kd_upb = $1`,
              [targetUpb]
            );
            const nextReg = Number(regRes.rows[0]?.next_reg || 1);

            if (kib === "b") {
              await client.query(
                `INSERT INTO tbl_kib_b
                  (no_register, tgl_perolehan, tgl_buku, kd_upb, kd_pemilik, no_bukti, kd_aset5, kd_aset108,
                   nm_barang, merk, kondisi, asal_usul, nilai, status, usulan, kd_paket, pelihara, jum, "user", tgl_update, aksi, pakta)
                 VALUES ($1,$2,$2,$3,12,$4,$5,$5,$6,$7,1,'Pembelian',$8,0,0,0,0,1,$9,NOW(),'KIRIM_KIB',0)`,
                [nextReg, tgl, targetUpb, noBukti, code, it.nm_barang || "Barang Modal", it.merk || "", harga, session.username]
              );
            } else if (kib === "a") {
              await client.query(
                `INSERT INTO tbl_kib_a
                  (no_register, tgl_perolehan, tgl_buku, kd_upb, kd_pemilik, no_bukti, kd_aset5, kd_aset108,
                   nm_barang, asal_usul, nilai, status, usulan, pelihara, jum, "user", tgl_update, aksi)
                 VALUES ($1,$2,$2,$3,12,$4,$5,$5,$6,'Pembelian',$7,0,0,0,1,$8,NOW(),'KIRIM_KIB')`,
                [nextReg, tgl, targetUpb, noBukti, code, it.nm_barang || "Tanah", harga, session.username]
              );
            } else {
              await client.query(
                `INSERT INTO tbl_kib_${kib}
                  (no_register, tgl_perolehan, tgl_buku, kd_upb, kd_pemilik, no_bukti, kd_aset5, kd_aset108,
                   nm_barang, asal_usul, nilai, status, usulan, jum, "user", tgl_update, aksi)
                 VALUES ($1,$2,$2,$3,12,$4,$5,$5,$6,'Pembelian',$7,0,0,1,$8,NOW(),'KIRIM_KIB')`,
                [nextReg, tgl, targetUpb, noBukti, code, it.nm_barang || "Aset Tetap", harga, session.username]
              );
            }
            inserted++;
          }
        }
        await client.query(`UPDATE trdpengadaan_modal SET status = 1 WHERE no_bukti = $1`, [noBukti]);
      });

      return NextResponse.json({
        ok: true,
        inserted,
        message: `${inserted} unit aset berhasil dikirim ke KIB!`,
      });
    }

    const noBukti = String(body.no_bukti || "").trim();
    const tglBukti = String(body.tgl_bukti || new Date().toISOString().slice(0, 10));
    const kdSkpd = String(body.kd_skpd || session.kd_skpd || session.kd_unit || "").trim();
    const nmSkpd = String(body.nm_skpd || session.ket || "").trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!noBukti || !kdSkpd) {
      return NextResponse.json({ error: "Nomor Bukti dan SKPD wajib diisi" }, { status: 400 });
    }

    const total =
      items.length > 0
        ? items.reduce(
            (sum: number, it: { jumlah?: number; nilai?: number }) =>
              sum + Number(it.jumlah || 1) * Number(it.nilai || 0),
            0
          )
        : Number(body.total || 0);

    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO trhpengadaan_modal
          (no_bukti, tgl_bukti, no_sp2d, ket, username, tgl_update, kd_skpd, kd_unit, nm_skpd,
           total, kd_bku, pemeriksa, rekanan, pptk, kpa, kode, reklas)
         VALUES ($1,$2,$3,$4,$5,NOW(),$6,$7,$8,$9,0,0,$10,$11,$12,$13,0)`,
        [
          noBukti,
          tglBukti,
          body.no_sp2d || "",
          body.ket || "",
          session.username,
          kdSkpd,
          body.kd_unit || session.kd_unit || kdSkpd,
          nmSkpd,
          total,
          body.rekanan || "",
          body.pptk || "",
          body.kpa || "",
          Number(body.kode || 1),
        ]
      );

      for (const it of items) {
        const jml = Number(it.jumlah || 1);
        const harga = Number(it.nilai || 0);
        await client.query(
          `INSERT INTO trdpengadaan_modal
            (no_bukti, tgl_bukti, no_sp2d, kd_rek5, nm_rek5, kd_barang, nm_barang,
             jumlah, nilai, total, merk, satuan, jns, kd_skpd, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,0,$13,0)`,
          [
            noBukti,
            tglBukti,
            body.no_sp2d || "",
            it.kd_rek5 || "",
            it.nm_rek5 || "",
            it.kd_barang || "",
            it.nm_barang || "",
            jml,
            harga,
            jml * harga,
            it.merk || "",
            it.satuan || "Unit",
            kdSkpd,
          ]
        );
      }
    });

    return NextResponse.json({ ok: true, no_bukti: noBukti });
  } catch (error) {
    console.error("POST pengadaan error:", error);
    return NextResponse.json({ error: "Gagal menyimpan pengadaan modal" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);
  if (!cap.canVerifyMutasi && !cap.canVerifySpm1 && !cap.canPostingLaporan) {
    return NextResponse.json({ error: "Tidak memiliki izin memverifikasi pengadaan" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const noBukti = String(body.no_bukti || "").trim();
    const kdBku = Number(body.kd_bku ?? 1);
    if (!noBukti) return NextResponse.json({ error: "no_bukti wajib diisi" }, { status: 400 });

    await query(
      `UPDATE trhpengadaan_modal SET kd_bku = $1, tgl_update = NOW() WHERE no_bukti = $2`,
      [kdBku, noBukti]
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH pengadaan error:", error);
    return NextResponse.json({ error: "Gagal memverifikasi pengadaan" }, { status: 500 });
  }
}
