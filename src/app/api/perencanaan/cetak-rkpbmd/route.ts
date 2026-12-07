import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope } from "@/lib/rbac";

export interface RkpbmdPrintItem {
  id: number;
  kd_rekening: string;
  nm_rekening: string;
  kd_barang: string;
  nm_barang: string;
  jumlah: number;
  satuan: string;
  status_barang: string;
  kondisi: string;
  nama_pemeliharaan: string;
  keterangan: string;
  harga: number;
}

export interface RkpbmdPrintGroup {
  no: number;
  kd_kegiatan: string;
  nm_kegiatan: string;
  items: RkpbmdPrintItem[];
}

export interface RkpbmdSigner {
  nama: string;
  jabatan: string;
  nip: string;
  pangkat: string;
}

export interface RkpbmdPrintPayload {
  meta: {
    provinsi: string;
    kabupaten: string;
    kd_bidang: string;
    nm_bidang: string;
    kd_unit: string;
    nm_unit: string;
    kd_sub: string;
    nm_sub_unit: string;
    kd_upb: string;
    nm_upb: string;
    kode_lokasi: string;
    tahun: string;
    tempat: string;
    tanggal: string;
    tanggal_formatted: string;
  };
  groups: RkpbmdPrintGroup[];
  total_items: number;
  total_jumlah: number;
  ttd_left: RkpbmdSigner | null;
  ttd_right: RkpbmdSigner | null;
}

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function formatTanggalLong(dateStr: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((dateStr || "").trim());
  if (!m) return "";
  const yyyy = m[1];
  const mm = Number(m[2]) - 1;
  const dd = m[3];
  return `${dd} ${BULAN_ID[mm] || m[2]} ${yyyy}`;
}

function parseNumeric(val: unknown, fallback: number): number {
  if (val === null || val === undefined) return fallback;
  const s = String(val).trim().replace(",", ".");
  if (!s) return fallback;
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}

function escapeHtml(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildExcelHtml(payload: RkpbmdPrintPayload): string {
  const { meta, groups, total_jumlah, ttd_left, ttd_right } = payload;

  let bodyRows = "";
  if (groups.length === 0) {
    bodyRows = `<tr><td colspan="12" style="text-align:center;padding:16px;">Tidak ada data usulan RKPBMD untuk filter yang dipilih.</td></tr>`;
  } else {
    for (const grp of groups) {
      bodyRows += `
        <tr>
          <td style="text-align:center;font-weight:bold;">${grp.no}</td>
          <td style="font-weight:bold;">${escapeHtml(grp.nm_kegiatan)}</td>
          <td></td><td></td><td></td><td></td><td></td><td></td>
          <td></td><td></td><td></td>
          <td></td>
        </tr>
      `;
      for (const it of grp.items) {
        bodyRows += `
          <tr>
            <td></td>
            <td style="padding-left:10px;">- ${escapeHtml(it.nm_rekening || it.nm_barang)}</td>
            <td style="mso-number-format:'\\@';">${escapeHtml(it.kd_barang)}</td>
            <td>${escapeHtml(it.nm_barang)}</td>
            <td style="text-align:center;">${it.jumlah}</td>
            <td style="text-align:center;">${escapeHtml(it.satuan)}</td>
            <td style="text-align:center;">${escapeHtml(it.status_barang)}</td>
            <td style="text-align:center;">${escapeHtml(it.kondisi)}</td>
            <td>${escapeHtml(it.nama_pemeliharaan)}</td>
            <td style="text-align:center;">${it.jumlah}</td>
            <td style="text-align:center;">${escapeHtml(it.satuan)}</td>
            <td>${escapeHtml(it.keterangan)}</td>
          </tr>
        `;
      }
    }
    bodyRows += `
      <tr>
        <td colspan="9" style="text-align:center;font-weight:bold;">JUMLAH TOTAL</td>
        <td style="text-align:center;font-weight:bold;">${total_jumlah}</td>
        <td></td>
        <td></td>
      </tr>
    `;
  }

  const rightDateLine = meta.tanggal_formatted
    ? `${escapeHtml(meta.tempat)}, ${escapeHtml(meta.tanggal_formatted)}`
    : `${escapeHtml(meta.tempat)},`;

  return `\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
<style>
  body { font-family: "Times New Roman", Times, serif; font-size: 10pt; color: #000; }
  table.rkpbmd { border-collapse: collapse; width: 100%; font-size: 9pt; }
  table.rkpbmd th, table.rkpbmd td { border: 1px solid #000; padding: 3px 5px; vertical-align: top; }
  table.rkpbmd th { text-align: center; vertical-align: middle; font-weight: bold; }
  table.meta td { border: none; padding: 1px 4px; font-size: 9.5pt; }
  table.ttd td { border: none; text-align: center; font-size: 9.5pt; }
</style>
</head>
<body>
  <table style="width:100%;border:none;">
    <tr>
      <td colspan="12" style="text-align:center;font-weight:bold;font-size:12pt;">USULAN RENCANA KEBUTUHAN PEMELIHARAAN BARANG MILIK DAERAH</td>
    </tr>
    <tr>
      <td colspan="12" style="text-align:center;font-weight:bold;font-size:11pt;">(RENCANA PEMELIHARAAN)</td>
    </tr>
    <tr>
      <td colspan="12" style="text-align:center;font-weight:bold;font-size:11pt;">TAHUN ${escapeHtml(meta.tahun || "-")}</td>
    </tr>
    <tr><td colspan="12">&nbsp;</td></tr>
  </table>

  <table class="meta" style="width:100%;">
    <tr>
      <td colspan="2" style="font-weight:bold;">Provinsi</td>
      <td colspan="7">: ${escapeHtml(meta.provinsi)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">Kabupaten/Kota</td>
      <td colspan="7">: ${escapeHtml(meta.kabupaten)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">Bidang</td>
      <td colspan="7">: ${escapeHtml(meta.nm_bidang)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">Unit</td>
      <td colspan="7">: ${escapeHtml(meta.nm_unit)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">Sub Unit</td>
      <td colspan="7">: ${escapeHtml(meta.nm_sub_unit)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">UPB</td>
      <td colspan="7">: ${escapeHtml(meta.nm_upb)}</td>
      <td style="font-weight:bold;text-align:right;">Kode Lokasi</td>
      <td colspan="2" style="font-weight:bold;mso-number-format:'\\@';">: ${escapeHtml(meta.kode_lokasi)}</td>
    </tr>
  </table>
  <br/>

  <table class="rkpbmd">
    <thead>
      <tr>
        <th rowspan="2">No.</th>
        <th rowspan="2">Kuasa Pengguna Barang/Program/Kegiatan/Output</th>
        <th colspan="6">Barang Yang Dipelihara</th>
        <th colspan="3">Usulan Kebutuhan Pemeliharaan</th>
        <th rowspan="2">Keterangan</th>
      </tr>
      <tr>
        <th>Kode Barang</th>
        <th>Nama Barang</th>
        <th>Jumlah</th>
        <th>Satuan</th>
        <th>Status Barang</th>
        <th>Kondisi</th>
        <th>Nama Pemeliharaan</th>
        <th>Jumlah</th>
        <th>Satuan</th>
      </tr>
      <tr>
        <th>1</th>
        <th>2</th>
        <th>3</th>
        <th>4</th>
        <th>5</th>
        <th>6</th>
        <th>7</th>
        <th>8</th>
        <th>9</th>
        <th>10</th>
        <th>11</th>
        <th>12</th>
      </tr>
    </thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>

  <br/><br/>
  <table class="ttd" style="width:100%;">
    <tr>
      <td colspan="6">Mengetahui,<br/><b>${escapeHtml(ttd_left?.jabatan || "KEPALA OPD")}</b></td>
      <td colspan="6">${rightDateLine}<br/><b>${escapeHtml(ttd_right?.jabatan || "PENGURUS BARANG")}</b></td>
    </tr>
    <tr><td colspan="12" style="height:54px;">&nbsp;</td></tr>
    <tr>
      <td colspan="6"><b>(${escapeHtml(ttd_left?.nama || "........................................")})</b><br/>NIP. ${escapeHtml(ttd_left?.nip || "-")}</td>
      <td colspan="6"><b>(${escapeHtml(ttd_right?.nama || "........................................")})</b><br/>NIP. ${escapeHtml(ttd_right?.nip || "-")}</td>
    </tr>
  </table>
</body>
</html>`;
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  let kdBidang = (searchParams.get("kd_bidang") || "").trim();
  let kdUnit = (searchParams.get("kd_unit") || "").trim();
  let kdSub = (searchParams.get("kd_sub") || "").trim();
  let kdUpb = (searchParams.get("kd_upb") || "").trim();
  const tahun = (searchParams.get("tahun") || "").trim();
  const tempat = (searchParams.get("tempat") || "Sipirok").trim() || "Sipirok";
  const tanggal = (searchParams.get("tanggal") || "").trim();
  const format = (searchParams.get("format") || "json").toLowerCase();

  // Enforce session org scope for non-level-1 users
  if (session.level === "4" && session.kd_upb) {
    kdUpb = session.kd_upb;
  } else if (session.level === "3" && session.kd_sub) {
    kdSub = session.kd_sub;
    if (kdUpb && !kdUpb.startsWith(kdSub)) kdUpb = "";
  } else if (session.level === "2" && session.kd_unit) {
    kdUnit = session.kd_unit;
    if (kdSub && !kdSub.startsWith(kdUnit)) kdSub = "";
    if (kdUpb && !kdUpb.startsWith(kdUnit)) kdUpb = "";
  }

  try {
    // 1. Resolve org hierarchy metadata
    const [provRes, kabRes] = await Promise.all([
      query<{ nm_prov: string }>(`SELECT TRIM(nm_prov) AS nm_prov FROM ms_provinsi LIMIT 1`),
      query<{ nm_kab_kota: string }>(`SELECT TRIM(nm_kab_kota) AS nm_kab_kota FROM ms_kab_kota LIMIT 1`),
    ]);

    const provinsi = (provRes.rows[0]?.nm_prov || "SUMATERA UTARA").toUpperCase();
    const rawKab = (kabRes.rows[0]?.nm_kab_kota || "TAPANULI SELATAN").toUpperCase();
    const kabupaten = rawKab.replace(/^KABUPATEN\s+/i, "").trim();

    let nmBidang = "";
    let nmUnit = "";
    let nmSubUnit = "";
    let nmUpb = "";

    if (kdUpb) {
      const upbRes = await query<{
        kd_bidang: string;
        kd_unit: string;
        kd_sub: string;
        kd_upb: string;
        nm_upb: string;
      }>(`SELECT kd_bidang, kd_unit, kd_sub, kd_upb, TRIM(nm_upb) AS nm_upb FROM ms_upb WHERE kd_upb = $1 LIMIT 1`, [
        kdUpb,
      ]);
      if (upbRes.rows[0]) {
        nmUpb = upbRes.rows[0].nm_upb;
        if (!kdSub) kdSub = upbRes.rows[0].kd_sub;
        if (!kdUnit) kdUnit = upbRes.rows[0].kd_unit;
        if (!kdBidang) kdBidang = upbRes.rows[0].kd_bidang;
      }
    }
    if (kdSub) {
      const subRes = await query<{ kd_unit: string; kd_bidang: string; nm_sub_unit: string }>(
        `SELECT kd_unit, kd_bidang, TRIM(nm_sub_unit) AS nm_sub_unit FROM ms_sub_unit WHERE kd_sub = $1 LIMIT 1`,
        [kdSub]
      );
      if (subRes.rows[0]) {
        nmSubUnit = subRes.rows[0].nm_sub_unit;
        if (!kdUnit) kdUnit = subRes.rows[0].kd_unit;
        if (!kdBidang) kdBidang = subRes.rows[0].kd_bidang;
      }
    }
    if (kdUnit) {
      const unitRes = await query<{ kd_bidang: string; nm_unit: string }>(
        `SELECT kd_bidang, TRIM(nm_unit) AS nm_unit FROM ms_unit WHERE kd_unit = $1 LIMIT 1`,
        [kdUnit]
      );
      if (unitRes.rows[0]) {
        nmUnit = unitRes.rows[0].nm_unit;
        if (!kdBidang) kdBidang = unitRes.rows[0].kd_bidang;
      }
    }
    if (kdBidang) {
      const bidRes = await query<{ nm_bidang: string }>(
        `SELECT TRIM(nm_bidang) AS nm_bidang FROM ms_bidang WHERE kd_bidang = $1 LIMIT 1`,
        [kdBidang]
      );
      if (bidRes.rows[0]) {
        nmBidang = bidRes.rows[0].nm_bidang;
      }
    }

    // 2. Fetch RKPBMD rows
    const params: unknown[] = [];
    const where: string[] = [];

    const targetPrefix = kdUpb || kdSub || kdUnit || (kdBidang ? `2.10.${kdBidang}` : "");
    const scope = buildUpbScope(session, "r.kd_upb", params, targetPrefix);
    if (scope) where.push(scope);

    if (tahun && /^\d{4}$/.test(tahun)) {
      params.push(`${tahun}-01-01`, `${tahun}-12-31`);
      where.push(`r.tgl BETWEEN $${params.length - 1}::date AND $${params.length}::date`);
    }

    const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const rawRowsRes = await query<{
      id: string;
      kd_upb: string;
      kd_kegiatan: string;
      nm_kegiatan: string;
      kd_rekening: string;
      nm_rekening: string;
      kd_barang: string;
      nm_barang: string;
      merk: string;
      jumlah: string;
      satuan: string;
      status_barang: string;
      kondisi: string;
      keterangan: string;
      harga: string;
    }>(
      `SELECT r.id, r.kd_upb,
              COALESCE(TRIM(r.kd_kegiatan), '') AS kd_kegiatan,
              COALESCE(TRIM(r.nm_kegiatan), '') AS nm_kegiatan,
              COALESCE(TRIM(r.kd_rekening), '') AS kd_rekening,
              COALESCE(TRIM(r.nm_rekening), '') AS nm_rekening,
              COALESCE(TRIM(r.kd_barang), '') AS kd_barang,
              COALESCE(TRIM(r.nm_barang), '') AS nm_barang,
              COALESCE(TRIM(r.merk), '') AS merk,
              r.jumlah,
              COALESCE(TRIM(r.satuan), '') AS satuan,
              COALESCE(TRIM(r.status_barang), '') AS status_barang,
              COALESCE(TRIM(r.kondisi), '') AS kondisi,
              COALESCE(TRIM(r.keterangan), '') AS keterangan,
              r.harga
       FROM tbl_rkpbmd r
       ${wSql}
       ORDER BY r.kd_kegiatan ASC, r.id ASC
       LIMIT 2000`,
      params
    );

    const rawRows = rawRowsRes.rows;

    // 3. Resolve missing nm_kegiatan & nm_rekening if any
    const missingKeg = Array.from(
      new Set(rawRows.filter((r) => !r.nm_kegiatan && r.kd_kegiatan).map((r) => r.kd_kegiatan))
    );
    const missingRek = Array.from(
      new Set(rawRows.filter((r) => !r.nm_rekening && r.kd_rekening).map((r) => r.kd_rekening))
    );

    const kegMap = new Map<string, string>();
    const rekMap = new Map<string, string>();

    if (missingKeg.length > 0) {
      const exactKeg = await query<{ kd: string; nm: string }>(
        `SELECT kd, nm FROM (
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 1 AS prio
           FROM tbl_rkpbmd WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 2 AS prio
           FROM tbl_rkbmd WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 3 AS prio
           FROM m_giat WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
         ) x ORDER BY prio ASC`,
        [missingKeg]
      );
      for (const row of exactKeg.rows) {
        if (!kegMap.has(row.kd)) kegMap.set(row.kd, row.nm);
      }
    }

    if (missingRek.length > 0) {
      const exactRek = await query<{ kd: string; nm: string }>(
        `SELECT kd, nm FROM (
           SELECT TRIM(kd_rekening) AS kd, TRIM(nm_rekening) AS nm, 1 AS prio
           FROM tbl_rkpbmd WHERE TRIM(kd_rekening) = ANY($1::text[]) AND TRIM(COALESCE(nm_rekening,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_rekening) AS kd, TRIM(nm_rekening) AS nm, 2 AS prio
           FROM tbl_rkbmd WHERE TRIM(kd_rekening) = ANY($1::text[]) AND TRIM(COALESCE(nm_rekening,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_rek5) AS kd, TRIM(nm_rek5) AS nm, 3 AS prio
           FROM ms_rek5 WHERE TRIM(kd_rek5) = ANY($1::text[]) AND TRIM(COALESCE(nm_rek5,'')) <> ''
         ) x ORDER BY prio ASC`,
        [missingRek]
      );
      for (const row of exactRek.rows) {
        if (!rekMap.has(row.kd)) rekMap.set(row.kd, row.nm);
      }
    }

    // 4. Group by kd_kegiatan preserving exact order
    const groupMap = new Map<string, RkpbmdPrintGroup>();
    const groups: RkpbmdPrintGroup[] = [];
    let totalJumlah = 0;

    for (const r of rawRows) {
      const resolvedKeg =
        r.nm_kegiatan || kegMap.get(r.kd_kegiatan) || r.kd_kegiatan || "Pemeliharaan BMD";
      const resolvedRek = r.nm_rekening || rekMap.get(r.kd_rekening) || r.kd_rekening || r.nm_barang;
      const groupKey = r.kd_kegiatan || resolvedKeg;

      let grp = groupMap.get(groupKey);
      if (!grp) {
        grp = {
          no: groups.length + 1,
          kd_kegiatan: r.kd_kegiatan,
          nm_kegiatan: resolvedKeg,
          items: [],
        };
        groupMap.set(groupKey, grp);
        groups.push(grp);
      }

      const jumlah = parseNumeric(r.jumlah, 0);
      totalJumlah += jumlah;

      grp.items.push({
        id: Number(r.id),
        kd_rekening: r.kd_rekening,
        nm_rekening: resolvedRek,
        kd_barang: r.kd_barang,
        nm_barang: r.nm_barang,
        jumlah,
        satuan: r.satuan || "Tahun",
        status_barang: r.status_barang,
        kondisi: r.kondisi || "Baik",
        nama_pemeliharaan: r.merk || r.keterangan || r.nm_barang,
        keterangan: r.keterangan || r.merk || "",
        harga: parseNumeric(r.harga, 0),
      });
    }

    // 5. Resolve signers from tbl_ttd (PA on left, Pengurus Barang on right)
    const ttdScope = kdUpb || kdSub || kdUnit || "";
    let ttdLeft: RkpbmdSigner | null = null;
    let ttdRight: RkpbmdSigner | null = null;

    if (ttdScope) {
      const ttdRes = await query<{
        id: string;
        kode: string;
        nama: string;
        jabatan: string;
        nip: string;
        pangkat: string;
      }>(
        `SELECT id, TRIM(COALESCE(kode,'')) AS kode,
                TRIM(COALESCE(nama,'')) AS nama,
                TRIM(COALESCE(jabatan,'')) AS jabatan,
                TRIM(COALESCE(nip,'')) AS nip,
                TRIM(COALESCE(pangkat,'')) AS pangkat
         FROM tbl_ttd
         WHERE kd_upb = $1 OR kd_upb LIKE $2
         ORDER BY (CASE WHEN kd_upb = $1 THEN 0 ELSE 1 END), id ASC`,
        [ttdScope, `${ttdScope}%`]
      );

      const ttdRows = ttdRes.rows;
      const paCandidates = ttdRows.filter((t) => t.kode.toUpperCase() === "PA");
      const kpaCandidates = ttdRows.filter((t) => t.kode.toUpperCase() === "KPA");
      const leftPick = paCandidates[0] || kpaCandidates[0] || null;
      if (leftPick) {
        ttdLeft = {
          nama: leftPick.nama,
          jabatan: leftPick.jabatan,
          nip: leftPick.nip,
          pangkat: leftPick.pangkat,
        };
      }

      const pbRows = ttdRows.filter((t) => t.kode.toUpperCase() === "PB");
      const rightPick =
        pbRows.find((t) => t.jabatan.toUpperCase() === "PENGURUS BARANG" && t.pangkat !== "") ||
        pbRows.find((t) => t.jabatan.toUpperCase() === "PENGURUS BARANG") ||
        pbRows.find((t) => t.jabatan.toUpperCase().includes("PENGURUS BARANG")) ||
        pbRows[0] ||
        null;
      if (rightPick) {
        ttdRight = {
          nama: rightPick.nama,
          jabatan: rightPick.jabatan,
          nip: rightPick.nip,
          pangkat: rightPick.pangkat,
        };
      }
    }

    const kodeLokasi = kdUpb
      ? `12.${kdUpb}`
      : kdSub
      ? `12.${kdSub}`
      : kdUnit
      ? `12.${kdUnit}`
      : "12.2.10";

    const payload: RkpbmdPrintPayload = {
      meta: {
        provinsi,
        kabupaten,
        kd_bidang: kdBidang,
        nm_bidang: nmBidang || "-",
        kd_unit: kdUnit,
        nm_unit: nmUnit || "-",
        kd_sub: kdSub,
        nm_sub_unit: nmSubUnit || "-",
        kd_upb: kdUpb,
        nm_upb: nmUpb || "-",
        kode_lokasi: kodeLokasi,
        tahun: tahun || "-",
        tempat,
        tanggal,
        tanggal_formatted: formatTanggalLong(tanggal),
      },
      groups,
      total_items: rawRows.length,
      total_jumlah: totalJumlah,
      ttd_left: ttdLeft,
      ttd_right: ttdRight,
    };

    if (format === "excel") {
      const html = buildExcelHtml(payload);
      const safeUpb = (kdUpb || kdUnit || "ALL").replace(/[^a-zA-Z0-9._-]/g, "_");
      const safeYear = (tahun || "SEMUA").replace(/[^0-9A-Za-z]/g, "");
      return new NextResponse(html, {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.ms-excel; charset=utf-8",
          "Content-Disposition": `attachment; filename="RKPBMD_${safeUpb}_${safeYear}.xls"`,
        },
      });
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("GET cetak-rkpbmd error:", error);
    return NextResponse.json({ error: "Gagal memuat data cetak RKPBMD" }, { status: 500 });
  }
}
