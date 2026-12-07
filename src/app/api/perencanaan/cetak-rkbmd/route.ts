import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope } from "@/lib/rbac";

export interface RkbmdPrintItem {
  id: number;
  kd_rekening: string;
  nm_rekening: string;
  kd_barang: string;
  nm_barang: string;
  jumlah: number;
  satuan: string;
  jumlah_maximum: number;
  opt_kd_barang: string;
  opt_nm_barang: string;
  jumlah_optimal: number;
  kebutuhan_riil: number;
  keterangan: string;
  harga: number;
}

export interface RkbmdPrintGroup {
  no: number;
  kd_kegiatan: string;
  nm_kegiatan: string;
  items: RkbmdPrintItem[];
}

export interface RkbmdSigner {
  nama: string;
  jabatan: string;
  nip: string;
  pangkat: string;
}

export interface RkbmdPrintPayload {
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
  groups: RkbmdPrintGroup[];
  total_items: number;
  ttd_left: RkbmdSigner | null;
  ttd_right: RkbmdSigner | null;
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
  if (!m) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    return `${dd} ${BULAN_ID[now.getMonth()]} ${now.getFullYear()}`;
  }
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

function buildExcelHtml(payload: RkbmdPrintPayload): string {
  const { meta, groups, ttd_left, ttd_right } = payload;

  let bodyRows = "";
  if (groups.length === 0) {
    bodyRows = `<tr><td colspan="15" style="text-align:center;padding:16px;">Tidak ada data usulan RKBMD untuk filter yang dipilih.</td></tr>`;
  } else {
    for (const grp of groups) {
      bodyRows += `
        <tr>
          <td style="text-align:center;font-weight:bold;">${grp.no}</td>
          <td style="font-weight:bold;">${escapeHtml(grp.nm_kegiatan)}</td>
          <td></td><td></td><td></td><td></td>
          <td></td><td></td>
          <td></td><td></td><td></td><td></td>
          <td></td><td></td>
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
            <td style="text-align:center;">${it.jumlah_maximum}</td>
            <td style="text-align:center;">${escapeHtml(it.satuan)}</td>
            <td style="mso-number-format:'\\@';">${escapeHtml(it.opt_kd_barang)}</td>
            <td>${escapeHtml(it.opt_nm_barang)}</td>
            <td style="text-align:center;">${it.jumlah_optimal}</td>
            <td style="text-align:center;">${escapeHtml(it.satuan)}</td>
            <td style="text-align:center;">${it.kebutuhan_riil}</td>
            <td style="text-align:center;">${escapeHtml(it.satuan)}</td>
            <td>${escapeHtml(it.keterangan)}</td>
          </tr>
        `;
      }
    }
  }

  return `\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
<style>
  body { font-family: "Times New Roman", Times, serif; font-size: 10pt; color: #000; }
  table.rkbmd { border-collapse: collapse; width: 100%; font-size: 9pt; }
  table.rkbmd th, table.rkbmd td { border: 1px solid #000; padding: 3px 5px; vertical-align: top; }
  table.rkbmd th { text-align: center; vertical-align: middle; font-weight: bold; }
  table.meta td { border: none; padding: 1px 4px; font-size: 9.5pt; }
  table.ttd td { border: none; text-align: center; font-size: 9.5pt; }
</style>
</head>
<body>
  <table style="width:100%;border:none;">
    <tr>
      <td colspan="15" style="text-align:center;font-weight:bold;font-size:12pt;">USULAN RENCANA KEBUTUHAN PENGADAAN BARANG MILIK DAERAH</td>
    </tr>
    <tr>
      <td colspan="15" style="text-align:center;font-weight:bold;font-size:11pt;">(RENCANA PENGADAAN)</td>
    </tr>
    <tr>
      <td colspan="15" style="text-align:center;font-weight:bold;font-size:11pt;">TAHUN ${escapeHtml(meta.tahun || "-")}</td>
    </tr>
    <tr><td colspan="15">&nbsp;</td></tr>
  </table>

  <table class="meta" style="width:100%;">
    <tr>
      <td colspan="2" style="font-weight:bold;">Provinsi</td>
      <td colspan="10">: ${escapeHtml(meta.provinsi)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">Kabupaten/Kota</td>
      <td colspan="10">: ${escapeHtml(meta.kabupaten)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">Bidang</td>
      <td colspan="10">: ${escapeHtml(meta.nm_bidang)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">Unit</td>
      <td colspan="10">: ${escapeHtml(meta.nm_unit)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">Sub Unit</td>
      <td colspan="10">: ${escapeHtml(meta.nm_sub_unit)}</td>
      <td colspan="3"></td>
    </tr>
    <tr>
      <td colspan="2" style="font-weight:bold;">UPB</td>
      <td colspan="9">: ${escapeHtml(meta.nm_upb)}</td>
      <td colspan="2" style="font-weight:bold;text-align:right;">Kode Lokasi</td>
      <td colspan="2" style="font-weight:bold;mso-number-format:'\\@';">: ${escapeHtml(meta.kode_lokasi)}</td>
    </tr>
  </table>
  <br/>

  <table class="rkbmd">
    <thead>
      <tr>
        <th rowspan="2">No.</th>
        <th rowspan="2">Kuasa Pengguna Barang/Program/Kegiatan/Output</th>
        <th colspan="4">Usulan Barang Milik Daerah</th>
        <th colspan="2">Kebutuhan Maximum</th>
        <th colspan="4">Data Barang Yang Dapat Dioptimalisasikan</th>
        <th colspan="2">Kebutuhan Riil BMD</th>
        <th rowspan="2">Keterangan</th>
      </tr>
      <tr>
        <th>Kode Barang</th>
        <th>Nama Barang</th>
        <th>Jumlah</th>
        <th>Satuan</th>
        <th>Jumlah</th>
        <th>Satuan</th>
        <th>Kode Barang</th>
        <th>Nama Barang</th>
        <th>Jumlah</th>
        <th>Satuan</th>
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
        <th>13 = 7-11</th>
        <th>14</th>
        <th>15</th>
      </tr>
    </thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>

  <br/><br/>
  <table class="ttd" style="width:100%;">
    <tr>
      <td colspan="7">Mengetahui,<br/><b>${escapeHtml(ttd_left?.jabatan || "KEPALA OPD")}</b></td>
      <td colspan="2"></td>
      <td colspan="6">${escapeHtml(meta.tempat)}, ${escapeHtml(meta.tanggal_formatted)}<br/><b>${escapeHtml(ttd_right?.jabatan || "PENGURUS BARANG")}</b></td>
    </tr>
    <tr><td colspan="15" style="height:54px;">&nbsp;</td></tr>
    <tr>
      <td colspan="7"><b>(${escapeHtml(ttd_left?.nama || "........................................")})</b><br/>NIP. ${escapeHtml(ttd_left?.nip || "-")}</td>
      <td colspan="2"></td>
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
  const tanggal = (searchParams.get("tanggal") || new Date().toISOString().slice(0, 10)).trim();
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

    // 2. Fetch RKBMD rows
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
      jumlah: string;
      satuan: string;
      jumlah_maximum: string;
      jumlah_optimal: string;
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
              r.jumlah,
              COALESCE(TRIM(r.satuan), '') AS satuan,
              COALESCE(TRIM(r.jumlah_maximum), '') AS jumlah_maximum,
              COALESCE(TRIM(r.jumlah_optimal), '') AS jumlah_optimal,
              COALESCE(TRIM(r.keterangan), '') AS keterangan,
              r.harga
       FROM tbl_rkbmd r
       ${wSql}
       ORDER BY r.kd_kegiatan ASC, r.id ASC
       LIMIT 2000`,
      params
    );

    const rawRows = rawRowsRes.rows;

    // 3. Resolve missing nm_kegiatan and nm_rekening cleanly from reference & historical tables
    const missingKeg = Array.from(
      new Set(rawRows.filter((r) => !r.nm_kegiatan && r.kd_kegiatan).map((r) => r.kd_kegiatan))
    );
    const missingRek = Array.from(
      new Set(rawRows.filter((r) => !r.nm_rekening && r.kd_rekening).map((r) => r.kd_rekening))
    );

    const kegMap = new Map<string, string>();
    const rekMap = new Map<string, string>();

    if (missingKeg.length > 0) {
      // Exact match across tbl_rkbmd, tbl_rkpbmd, m_giat, trdrka, tbl_verifikasi_spm
      const exactKeg = await query<{ kd: string; nm: string }>(
        `SELECT kd, nm FROM (
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 1 AS prio
           FROM tbl_rkbmd WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 2 AS prio
           FROM tbl_rkpbmd WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 3 AS prio
           FROM m_giat WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_kegiatan) AS kd, TRIM(nm_kegiatan) AS nm, 4 AS prio
           FROM trdrka WHERE TRIM(kd_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_sub_kegiatan) AS kd, TRIM(nm_sub_kegiatan) AS nm, 5 AS prio
           FROM tbl_verifikasi_spm WHERE TRIM(kd_sub_kegiatan) = ANY($1::text[]) AND TRIM(COALESCE(nm_sub_kegiatan,'')) <> ''
         ) x
         ORDER BY prio ASC`,
        [missingKeg]
      );
      for (const row of exactKeg.rows) {
        if (!kegMap.has(row.kd)) kegMap.set(row.kd, row.nm);
      }

      // Suffix match for Permendagri 90 sub-kegiatan codes (e.g. "01.2.07.05")
      const stillMissingKeg = missingKeg.filter((k) => !kegMap.has(k) && k.length >= 10);
      if (stillMissingKeg.length > 0) {
        const suffixes = Array.from(new Set(stillMissingKeg.map((k) => k.slice(-10))));
        const sufRes = await query<{ suf: string; nm: string }>(
          `SELECT suf, nm FROM (
             SELECT RIGHT(TRIM(kd_kegiatan), 10) AS suf, TRIM(nm_kegiatan) AS nm, 1 AS prio
             FROM tbl_rkbmd
             WHERE RIGHT(TRIM(kd_kegiatan), 10) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
             UNION ALL
             SELECT RIGHT(TRIM(kd_kegiatan), 10) AS suf, TRIM(nm_kegiatan) AS nm, 2 AS prio
             FROM tbl_rkpbmd
             WHERE RIGHT(TRIM(kd_kegiatan), 10) = ANY($1::text[]) AND TRIM(COALESCE(nm_kegiatan,'')) <> ''
             UNION ALL
             SELECT RIGHT(TRIM(kd_sub_kegiatan), 10) AS suf, TRIM(nm_sub_kegiatan) AS nm, 3 AS prio
             FROM tbl_verifikasi_spm
             WHERE RIGHT(TRIM(kd_sub_kegiatan), 10) = ANY($1::text[]) AND TRIM(COALESCE(nm_sub_kegiatan,'')) <> ''
           ) x
           ORDER BY prio ASC`,
          [suffixes]
        );
        const sufMap = new Map<string, string>();
        for (const row of sufRes.rows) {
          if (!sufMap.has(row.suf)) sufMap.set(row.suf, row.nm);
        }
        for (const k of stillMissingKeg) {
          const hit = sufMap.get(k.slice(-10));
          if (hit) kegMap.set(k, hit);
        }
      }
    }

    if (missingRek.length > 0) {
      const exactRek = await query<{ kd: string; nm: string }>(
        `SELECT kd, nm FROM (
           SELECT TRIM(kd_rekening) AS kd, TRIM(nm_rekening) AS nm, 1 AS prio
           FROM tbl_rkbmd WHERE TRIM(kd_rekening) = ANY($1::text[]) AND TRIM(COALESCE(nm_rekening,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_rekening) AS kd, TRIM(nm_rekening) AS nm, 2 AS prio
           FROM tbl_rkpbmd WHERE TRIM(kd_rekening) = ANY($1::text[]) AND TRIM(COALESCE(nm_rekening,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_rek5) AS kd, TRIM(nm_rek5) AS nm, 3 AS prio
           FROM trdpengadaan_modal WHERE TRIM(kd_rek5) = ANY($1::text[]) AND TRIM(COALESCE(nm_rek5,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_rek5) AS kd, TRIM(nm_rek5) AS nm, 4 AS prio
           FROM ms_rek5 WHERE TRIM(kd_rek5) = ANY($1::text[]) AND TRIM(COALESCE(nm_rek5,'')) <> ''
           UNION ALL
           SELECT TRIM(kd_rek5) AS kd, TRIM(nm_rek5) AS nm, 5 AS prio
           FROM trdrka WHERE TRIM(kd_rek5) = ANY($1::text[]) AND TRIM(COALESCE(nm_rek5,'')) <> ''
         ) x
         ORDER BY prio ASC`,
        [missingRek]
      );
      for (const row of exactRek.rows) {
        if (!rekMap.has(row.kd)) rekMap.set(row.kd, row.nm);
      }
    }

    // 4. Group by kegiatan preserving order
    const groupMap = new Map<string, RkbmdPrintGroup>();
    const groups: RkbmdPrintGroup[] = [];

    for (const r of rawRows) {
      const resolvedKeg = r.nm_kegiatan || kegMap.get(r.kd_kegiatan) || r.kd_kegiatan || "Usulan Pengadaan BMD";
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
      const jmlMax = parseNumeric(r.jumlah_maximum, jumlah);
      const jmlOpt = parseNumeric(r.jumlah_optimal, 0);
      const kebRiil = Math.max(0, jmlMax - jmlOpt);

      grp.items.push({
        id: Number(r.id),
        kd_rekening: r.kd_rekening,
        nm_rekening: resolvedRek,
        kd_barang: r.kd_barang,
        nm_barang: r.nm_barang,
        jumlah,
        satuan: r.satuan || "Unit",
        jumlah_maximum: jmlMax,
        opt_kd_barang: "",
        opt_nm_barang: "",
        jumlah_optimal: jmlOpt,
        kebutuhan_riil: kebRiil,
        keterangan: r.keterangan,
        harga: parseNumeric(r.harga, 0),
      });
    }

    // 5. Resolve signers (PA on left, Pengurus Barang on right) from tbl_ttd
    const ttdScope = kdUpb || kdSub || kdUnit || "";
    let ttdLeft: RkbmdSigner | null = null;
    let ttdRight: RkbmdSigner | null = null;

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

      // Left signer: PA (Pengguna Anggaran / Kepala OPD), fallback KPA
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

      // Right signer: PB (Pengurus Barang) — prioritize exact "PENGURUS BARANG" with pangkat filled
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

    const payload: RkbmdPrintPayload = {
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
          "Content-Disposition": `attachment; filename="RKBMD_${safeUpb}_${safeYear}.xls"`,
        },
      });
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error("GET cetak-rkbmd error:", error);
    return NextResponse.json({ error: "Gagal memuat data cetak RKBMD" }, { status: 500 });
  }
}
