"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Loader2, Printer, X } from "lucide-react";
import type { RkpbmdPrintPayload } from "@/app/api/perencanaan/cetak-rkpbmd/route";

function CetakRkpbmdContent() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<RkpbmdPrintPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const queryString = searchParams.toString();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    fetch(`/api/perencanaan/cetak-rkpbmd?${queryString}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Gagal memuat dokumen cetak RKPBMD");
        }
        return res.json();
      })
      .then((json: RkpbmdPrintPayload) => {
        if (!active) return;
        setData(json);
        setLoading(false);
        if (json.meta?.tahun) {
          document.title = `USULAN RKPBMD TAHUN ${json.meta.tahun} - ${json.meta.nm_upb}`;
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
    const excelUrl = `/api/perencanaan/cetak-rkpbmd?${queryString}&format=excel`;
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
        <p className="text-sm font-medium">Menyiapkan Dokumen Usulan RKPBMD...</p>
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

  const { meta, groups, total_jumlah, ttd_left, ttd_right } = data;
  const rightDateLine = meta.tanggal_formatted
    ? `${meta.tempat}, ${meta.tanggal_formatted}`
    : `${meta.tempat},`;

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Landscape official print styling */}
      <style>{`
        @page {
          size: landscape;
          margin: 8mm 10mm;
        }
        .rkpbmd-doc {
          font-family: "Times New Roman", Times, Georgia, serif;
          color: #000000;
        }
        .rkpbmd-table {
          border-collapse: collapse;
          width: 100%;
          table-layout: auto;
        }
        .rkpbmd-table th,
        .rkpbmd-table td {
          border: 1px solid #000000;
          padding: 3px 5px;
          vertical-align: top;
          line-height: 1.25;
        }
        .rkpbmd-table th {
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
          .rkpbmd-page-wrap {
            padding: 0 !important;
            margin: 0 !important;
            max-width: none !important;
          }
        }
      `}</style>

      {/* Subtle Floating Action Bar (hidden on print) */}
      <div className="no-print sticky top-0 z-30 bg-slate-900/95 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="text-xs text-slate-200 flex items-center gap-2">
          <span className="font-bold text-white">Pratinjau Cetak R.K.P.B.M.D</span>
          <span className="text-slate-400">•</span>
          <span>Tahun {meta.tahun}</span>
          <span className="text-slate-400">•</span>
          <span>{data.total_items} item pemeliharaan</span>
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

      {/* Printable Official Document matching Image 3 */}
      <div className="rkpbmd-doc rkpbmd-page-wrap mx-auto px-5 py-4 max-w-[1440px]">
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
              USULAN RENCANA KEBUTUHAN PEMELIHARAAN BARANG MILIK DAERAH
            </div>
            <div className="text-[12px]">(RENCANA PEMELIHARAAN)</div>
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

        {/* 12-Column Permendagri 19/2016 RKPBMD Table */}
        <div className="overflow-x-auto">
          <table className="rkpbmd-table text-[10px]">
            <thead>
              <tr>
                <th rowSpan={2} className="w-[26px]">
                  No.
                </th>
                <th rowSpan={2} className="min-w-[230px]">
                  Kuasa Pengguna Barang/Program/Kegiatan/Output
                </th>
                <th colSpan={6}>Barang Yang Dipelihara</th>
                <th colSpan={3}>Usulan Kebutuhan Pemeliharaan</th>
                <th rowSpan={2} className="min-w-[190px]">
                  Keterangan
                </th>
              </tr>
              <tr>
                <th className="w-[74px]">Kode Barang</th>
                <th className="min-w-[140px]">Nama Barang</th>
                <th className="w-[40px]">Jumlah</th>
                <th className="w-[46px]">Satuan</th>
                <th className="w-[54px]">Status Barang</th>
                <th className="w-[48px]">Kondisi</th>
                <th className="min-w-[190px]">Nama Pemeliharaan</th>
                <th className="w-[40px]">Jumlah</th>
                <th className="w-[46px]">Satuan</th>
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
              </tr>
            </thead>
            <tbody>
              {groups.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center py-8 italic">
                    Tidak ada data usulan RKPBMD untuk {meta.nm_upb} Tahun {meta.tahun}.
                  </td>
                </tr>
              ) : (
                <>
                  {groups.map((grp) => (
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
                          <td className="text-center">{it.status_barang}</td>
                          <td className="text-center">{it.kondisi}</td>
                          <td>{it.nama_pemeliharaan}</td>
                          <td className="text-center">{it.jumlah}</td>
                          <td className="text-center">{it.satuan}</td>
                          <td>{it.keterangan}</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                  {/* JUMLAH TOTAL Footer Row matching Image 3 */}
                  <tr>
                    <td colSpan={9} className="text-center font-bold">
                      JUMLAH TOTAL
                    </td>
                    <td className="text-center font-bold">{total_jumlah}</td>
                    <td />
                    <td />
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* Official Signature Block matching Image 3 */}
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
            <div>{rightDateLine}</div>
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

export default function CetakRkpbmdPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      }
    >
      <CetakRkpbmdContent />
    </Suspense>
  );
}
