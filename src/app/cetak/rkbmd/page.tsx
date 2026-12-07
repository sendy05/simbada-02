"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Loader2, Printer, X } from "lucide-react";
import type { RkbmdPrintPayload } from "@/app/api/perencanaan/cetak-rkbmd/route";

function CetakRkbmdContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<RkbmdPrintPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const queryString = searchParams.toString();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    fetch(`/api/perencanaan/cetak-rkbmd?${queryString}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Gagal memuat dokumen cetak RKBMD");
        }
        return res.json();
      })
      .then((json: RkbmdPrintPayload) => {
        if (!active) return;
        setData(json);
        setLoading(false);
        if (json.meta?.tahun) {
          document.title = `USULAN RKBMD TAHUN ${json.meta.tahun} - ${json.meta.nm_upb}`;
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Terjadi kesalahan");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [queryString]);

  const handleDownloadExcel = () => {
    const excelUrl = `/api/perencanaan/cetak-rkbmd?${queryString}&format=excel`;
    const link = document.createElement("a");
    link.href = excelUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
        <p className="text-sm font-medium">Menyiapkan Dokumen Usulan RKBMD...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm font-semibold text-rose-600">{error || "Data tidak ditemukan"}</p>
        <button
          type="button"
          onClick={() => window.close()}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
        >
          Tutup Halaman
        </button>
      </div>
    );
  }

  const { meta, groups, ttd_left, ttd_right } = data;

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Landscape official print styling */}
      <style>{`
        @page {
          size: landscape;
          margin: 8mm 10mm;
        }
        .rkbmd-doc {
          font-family: "Times New Roman", Times, Georgia, serif;
          color: #000000;
        }
        .rkbmd-table {
          border-collapse: collapse;
          width: 100%;
          table-layout: auto;
        }
        .rkbmd-table th,
        .rkbmd-table td {
          border: 1px solid #000000;
          padding: 3px 5px;
          vertical-align: top;
          line-height: 1.25;
        }
        .rkbmd-table th {
          text-align: center;
          vertical-align: middle;
          font-weight: 700;
        }
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .rkbmd-page-wrap {
            padding: 0 !important;
            margin: 0 !important;
            max-width: none !important;
          }
        }
      `}</style>

      {/* Subtle Floating Action Bar (hidden on print) */}
      <div className="no-print sticky top-0 z-30 bg-slate-900/95 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="text-xs text-slate-200 flex items-center gap-2">
          <span className="font-bold text-white">Pratinjau Cetak R.K.B.M.D</span>
          <span className="text-slate-400">•</span>
          <span>Tahun {meta.tahun}</span>
          <span className="text-slate-400">•</span>
          <span>{data.total_items} item usulan</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel (.xls)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-xs font-semibold transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak / Simpan PDF
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1 && !window.opener) {
                window.history.back();
              } else {
                window.close();
              }
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Tutup
          </button>
        </div>
      </div>

      {/* Printable Official Document matching Image 2 */}
      <div className="rkbmd-doc rkbmd-page-wrap mx-auto px-5 py-4 max-w-[1440px]">
        {/* Header with Official Logo Left & Centered Bold Title */}
        <div className="flex items-start justify-between gap-4">
          <div className="w-[62px] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-tapsel.png"
              alt="Logo Kabupaten Tapanuli Selatan"
              className="w-[54px] h-auto object-contain"
            />
          </div>
          <div className="flex-1 text-center font-bold uppercase tracking-tight leading-snug pt-0.5">
            <div className="text-[13px]">
              USULAN RENCANA KEBUTUHAN PENGADAAN BARANG MILIK DAERAH
            </div>
            <div className="text-[12px]">(RENCANA PENGADAAN)</div>
            <div className="text-[12px]">TAHUN {meta.tahun}</div>
          </div>
          <div className="w-[62px] shrink-0" />
        </div>

        {/* Metadata Block Left + Kode Lokasi Right */}
        <div className="mt-4 mb-2 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-[11px] leading-[1.35]">
          <table className="border-collapse">
            <tbody>
              <tr>
                <td className="font-bold pr-8 py-0.5 whitespace-nowrap">Provinsi</td>
                <td className="font-bold py-0.5">: {meta.provinsi}</td>
              </tr>
              <tr>
                <td className="font-bold pr-8 py-0.5 whitespace-nowrap">Kabupaten/Kota</td>
                <td className="font-bold py-0.5">: {meta.kabupaten}</td>
              </tr>
              <tr>
                <td className="font-bold pr-8 py-0.5 whitespace-nowrap">Bidang</td>
                <td className="font-bold py-0.5">: {meta.nm_bidang}</td>
              </tr>
              <tr>
                <td className="font-bold pr-8 py-0.5 whitespace-nowrap">Unit</td>
                <td className="font-bold py-0.5">: {meta.nm_unit}</td>
              </tr>
              <tr>
                <td className="font-bold pr-8 py-0.5 whitespace-nowrap">Sub Unit</td>
                <td className="font-bold py-0.5">: {meta.nm_sub_unit}</td>
              </tr>
              <tr>
                <td className="font-bold pr-8 py-0.5 whitespace-nowrap">UPB</td>
                <td className="font-bold py-0.5">: {meta.nm_upb}</td>
              </tr>
            </tbody>
          </table>

          <div className="text-[11px] font-bold whitespace-nowrap pb-0.5 flex items-center gap-8">
            <span>Kode Lokasi</span>
            <span>: {meta.kode_lokasi}</span>
          </div>
        </div>

        {/* 15-Column Permendagri 19/2016 RKBMD Table */}
        <div className="overflow-x-auto">
          <table className="rkbmd-table text-[10px]">
            <thead>
              <tr>
                <th rowSpan={2} className="w-[26px]">
                  No.
                </th>
                <th rowSpan={2} className="min-w-[210px]">
                  Kuasa Pengguna Barang/Program/Kegiatan/Output
                </th>
                <th colSpan={4}>Usulan Barang Milik Daerah</th>
                <th colSpan={2}>Kebutuhan Maximum</th>
                <th colSpan={4}>Data Barang Yang Dapat Dioptimalisasikan</th>
                <th colSpan={2}>Kebutuhan Riil BMD</th>
                <th rowSpan={2} className="min-w-[190px]">
                  Keterangan
                </th>
              </tr>
              <tr>
                <th className="w-[78px]">Kode Barang</th>
                <th className="min-w-[140px]">Nama Barang</th>
                <th className="w-[42px]">Jumlah</th>
                <th className="w-[44px]">Satuan</th>
                <th className="w-[46px]">Jumlah</th>
                <th className="w-[44px]">Satuan</th>
                <th className="w-[62px]">Kode Barang</th>
                <th className="w-[82px]">Nama Barang</th>
                <th className="w-[42px]">Jumlah</th>
                <th className="w-[44px]">Satuan</th>
                <th className="w-[54px]">Jumlah</th>
                <th className="w-[44px]">Satuan</th>
              </tr>
              <tr className="text-[9.5px] font-normal">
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
                <th className="whitespace-nowrap">13 = 7-11</th>
                <th>14</th>
                <th>15</th>
              </tr>
            </thead>
            <tbody>
              {groups.length === 0 ? (
                <tr>
                  <td colSpan={15} className="text-center py-8 italic">
                    Tidak ada data usulan RKBMD untuk {meta.nm_upb} Tahun {meta.tahun}.
                  </td>
                </tr>
              ) : (
                groups.map((grp) => (
                  <React.Fragment key={`${grp.no}-${grp.kd_kegiatan}`}>
                    {/* Group Header Row (Kegiatan) */}
                    <tr>
                      <td className="text-center font-bold">{grp.no}</td>
                      <td className="font-bold">{grp.nm_kegiatan}</td>
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                    </tr>
                    {/* Detail Rows */}
                    {grp.items.map((it) => (
                      <tr key={it.id}>
                        <td />
                        <td className="pl-2">- {it.nm_rekening || it.nm_barang}</td>
                        <td className="whitespace-nowrap">{it.kd_barang}</td>
                        <td>{it.nm_barang}</td>
                        <td className="text-center">{it.jumlah}</td>
                        <td className="text-center">{it.satuan}</td>
                        <td className="text-center">{it.jumlah_maximum}</td>
                        <td className="text-center">{it.satuan}</td>
                        <td>{it.opt_kd_barang}</td>
                        <td>{it.opt_nm_barang}</td>
                        <td className="text-center">{it.jumlah_optimal}</td>
                        <td className="text-center">{it.satuan}</td>
                        <td className="text-center">{it.kebutuhan_riil}</td>
                        <td className="text-center">{it.satuan}</td>
                        <td>{it.keterangan}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Official Signature Block matching Image 2 */}
        <div className="mt-9 grid grid-cols-2 gap-8 text-center text-[11px] leading-snug break-inside-avoid">
          <div>
            <div>Mengetahui,</div>
            <div className="font-bold uppercase mt-0.5">
              {ttd_left?.jabatan || "KEPALA OPD"}
            </div>
            <div className="h-16" />
            <div className="font-bold">
              ({ttd_left?.nama || "........................................"})
            </div>
            <div>NIP. {ttd_left?.nip || "-"}</div>
          </div>

          <div>
            <div>
              {meta.tempat}, {meta.tanggal_formatted}
            </div>
            <div className="font-bold uppercase mt-0.5">
              {ttd_right?.jabatan || "PENGURUS BARANG"}
            </div>
            <div className="h-16" />
            <div className="font-bold">
              ({ttd_right?.nama || "........................................"})
            </div>
            <div>NIP. {ttd_right?.nip || "-"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CetakRkbmdPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      }
    >
      <CetakRkbmdContent />
    </Suspense>
  );
}
