"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, FileSpreadsheet, Loader2, Printer } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { CetakRkbmdDialog } from "@/components/CetakRkbmdDialog";
import { formatNumber, formatRupiah, formatTanggal } from "@/lib/format";

const REPORT_TYPES = [
  { id: "perencanaan", label: "Laporan Perencanaan — RKBMD & RKPBMD (C03)" },
  { id: "rekap_perskpd", label: "Rekapitulasi Aset Per SKPD (L02)" },
  { id: "rekon_neraca", label: "Rekon BMD & Neraca (L07)" },
  { id: "ebmd", label: "Laporan E-BMD (L08)" },
  { id: "kib", label: "Kartu Inventaris Barang / KIB (I01)" },
  { id: "rekap_persediaan", label: "Rekapitulasi Persediaan (M06)" },
  { id: "pengadaan", label: "Laporan Pengadaan Modal (D03)" },
  { id: "dmb", label: "Daftar & Rekap Mutasi Barang / DMB (G08/J01)" },
  { id: "aset_lainnya", label: "Laporan Aset Lainnya (L03)" },
];

const YEARS = ["2027", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018"];

export default function LaporanPage() {
  const searchParams = useSearchParams();
  const { user } = useAppContext();
  const urlJenis = searchParams.get("jenis") || "rekap_perskpd";

  const [jenis, setJenis] = useState(urlJenis);
  const [subJenis, setSubJenis] = useState("semua");
  const [kib, setKib] = useState("b");
  const [tahun, setTahun] = useState(user.tahun || "2026");
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Record<string, string | number | null>[]>([]);
  const [ttd, setTtd] = useState<Record<string, string>[]>([]);
  const [cetakDialogMode, setCetakDialogMode] = useState<"rkbmd" | "rkpbmd" | null>(null);

  // Sync when navigating between sidebar report links
  useEffect(() => {
    if (urlJenis && urlJenis !== jenis) {
      setJenis(urlJenis);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlJenis]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const sp = new URLSearchParams({ jenis, tahun, kib, sub: subJenis });
    fetch(`/api/laporan?${sp.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setRows(d.rows || []);
        setTtd(d.ttd || []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jenis, tahun, kib, subJenis]);

  const exportCsv = () => {
    if (rows.length === 0) return;
    const cols = Object.keys(rows[0]);
    const header = cols.join(",");
    const body = rows
      .map((r) =>
        cols
          .map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([header + "\n" + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `simbada-${jenis}-${tahun || "semua"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeReport = REPORT_TYPES.find((r) => r.id === jenis)?.label || "Laporan BMD";
  const grandTotalPerencanaan =
    jenis === "perencanaan"
      ? rows.reduce((s, r) => s + Number(r.total || 0), 0)
      : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Pusat Laporan & Rekonsiliasi BMD (C / D / I / J / L / M)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Siap cetak resmi ber-kop Pemerintah Kabupaten Tapanuli Selatan + Export CSV/Excel
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {jenis === "perencanaan" && (
            <>
              <button
                type="button"
                onClick={() => setCetakDialogMode("rkbmd")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Cetak R.K.B.M.D
              </button>
              <button
                type="button"
                onClick={() => setCetakDialogMode("rkpbmd")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Cetak R.K.P.B.M.D
              </button>
            </>
          )}
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak Resmi
          </button>
        </div>
      </div>

      {/* Report Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center no-print">
        <select
          value={jenis}
          onChange={(e) => setJenis(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white min-w-[280px]"
        >
          {REPORT_TYPES.map((rt) => (
            <option key={rt.id} value={rt.id}>
              {rt.label}
            </option>
          ))}
        </select>

        {jenis === "perencanaan" && (
          <select
            value={subJenis}
            onChange={(e) => setSubJenis(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="semua">RKBMD & RKPBMD (Semua)</option>
            <option value="rkbmd">RKBMD Pengadaan Saja</option>
            <option value="rkpbmd">RKPBMD Pemeliharaan Saja</option>
          </select>
        )}

        {(jenis === "kib" || jenis === "bi" || jenis === "kir") && (
          <select
            value={kib}
            onChange={(e) => setKib(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            {["a", "b", "c", "d", "e", "f", "g"].map((k) => (
              <option key={k} value={k}>
                KIB {k.toUpperCase()}
              </option>
            ))}
          </select>
        )}

        <select
          value={tahun}
          onChange={(e) => setTahun(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
        >
          <option value="semua">Semua Tahun</option>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              Tahun Anggaran {y}
            </option>
          ))}
        </select>

        <div className="ml-auto text-xs text-slate-500">
          Menampilkan <strong className="text-slate-900">{formatNumber(rows.length)}</strong> baris
        </div>
      </div>

      {/* Printable Official Document */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 print-area space-y-5">
        {/* Official Kop */}
        <div className="text-center border-b-2 border-slate-900 pb-4">
          <div className="text-xs font-bold uppercase tracking-widest text-slate-600">
            Pemerintah Kabupaten Tapanuli Selatan
          </div>
          <div className="text-base font-extrabold uppercase text-slate-900 mt-0.5">
            Badan Pengelola Keuangan, Pendapatan dan Aset Daerah
          </div>
          <div className="text-sm font-bold text-emerald-800 mt-2">{activeReport}</div>
          <div className="text-xs text-slate-500">
            {tahun === "semua" ? "Semua Tahun Anggaran" : `Tahun Anggaran ${tahun}`} • Lingkup:{" "}
            {user.ket || "Seluruh SKPD Kabupaten Tapanuli Selatan"}
          </div>
        </div>

        {/* Dynamic Report Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-600" />
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Tidak ada data laporan untuk Tahun Anggaran {tahun}.
            </div>
          ) : jenis === "perencanaan" ? (
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="border border-slate-200 px-2.5 py-2 text-center">Jenis</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-left">Tanggal</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-left">SKPD / UPB</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-left">Barang & Kegiatan</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-right">Volume</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-right">Harga Satuan</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-right">Total Anggaran</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.jenis_rencana}-${r.id}-${i}`} className="hover:bg-slate-50">
                    <td className="border border-slate-200 px-2.5 py-1.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          r.jenis_rencana === "RKBMD"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {r.jenis_rencana}
                      </span>
                    </td>
                    <td className="border border-slate-200 px-2.5 py-1.5 whitespace-nowrap">
                      {formatTanggal(r.tgl as string)}
                    </td>
                    <td className="border border-slate-200 px-2.5 py-1.5 max-w-[200px]">
                      <div className="font-medium text-slate-900">{r.nm_upb}</div>
                      <div className="text-[10px] font-mono text-slate-400">{r.kd_upb}</div>
                    </td>
                    <td className="border border-slate-200 px-2.5 py-1.5 max-w-[280px]">
                      <div className="font-semibold text-slate-900">{r.nm_barang}</div>
                      <div className="text-[11px] text-slate-500">
                        {r.nm_kegiatan || r.keterangan || "-"}
                      </div>
                    </td>
                    <td className="border border-slate-200 px-2.5 py-1.5 text-right whitespace-nowrap">
                      {formatNumber(r.jumlah)} {r.satuan || ""}
                    </td>
                    <td className="border border-slate-200 px-2.5 py-1.5 text-right whitespace-nowrap">
                      {formatRupiah(r.harga)}
                    </td>
                    <td className="border border-slate-200 px-2.5 py-1.5 text-right font-bold whitespace-nowrap">
                      {formatRupiah(r.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold">
                <tr>
                  <td colSpan={6} className="border border-slate-200 px-3 py-2 text-right">
                    Total Anggaran Perencanaan ({formatNumber(rows.length)} usulan)
                  </td>
                  <td className="border border-slate-200 px-3 py-2 text-right text-emerald-800">
                    {formatRupiah(grandTotalPerencanaan)}
                  </td>
                </tr>
              </tfoot>
            </table>
          ) : jenis === "dmb" || jenis === "rmb" ? (
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="border border-slate-200 px-3 py-2 text-left">KIB</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">No. Mutasi & Tanggal</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">UPB Asal</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">UPB Tujuan</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">Keterangan</th>
                  <th className="border border-slate-200 px-3 py-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="border border-slate-200 px-3 py-1.5 font-bold">{r.kib}</td>
                    <td className="border border-slate-200 px-3 py-1.5">
                      <div className="font-mono font-semibold">{r.no_mutasi}</div>
                      <div className="text-[11px] text-slate-500">{formatTanggal(r.tgl_mutasi as string)}</div>
                    </td>
                    <td className="border border-slate-200 px-3 py-1.5 font-mono">{r.kd_upb_lama}</td>
                    <td className="border border-slate-200 px-3 py-1.5">{r.nm_upb_baru}</td>
                    <td className="border border-slate-200 px-3 py-1.5">{r.keterangan || "-"}</td>
                    <td className="border border-slate-200 px-3 py-1.5 text-center">
                      {Number(r.status) === 1 ? "Disetujui" : "Usulan"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : jenis === "rekap_persediaan" || jenis === "persediaan" || jenis === "kartu_barang" ? (
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="border border-slate-200 px-3 py-2 text-left">SKPD</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Jenis Brg</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Saldo Awal</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Penerimaan</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Pengeluaran</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Saldo Akhir</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="border border-slate-200 px-3 py-2 font-medium">{r.nm_skpd}</td>
                    <td className="border border-slate-200 px-3 py-2 text-right">
                      {formatNumber(r.jenis_barang)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-right">{formatRupiah(r.saldo_awal)}</td>
                    <td className="border border-slate-200 px-3 py-2 text-right">{formatRupiah(r.nilai_masuk)}</td>
                    <td className="border border-slate-200 px-3 py-2 text-right">{formatRupiah(r.nilai_keluar)}</td>
                    <td className="border border-slate-200 px-3 py-2 text-right font-bold">{formatRupiah(r.saldo_akhir)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : jenis === "pengadaan" ? (
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="border border-slate-200 px-3 py-2 text-left">Kode SKPD</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">Nama SKPD</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Jml Transaksi</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Terverifikasi</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Total Belanja Modal</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="border border-slate-200 px-3 py-2 font-mono">{r.kd_skpd}</td>
                    <td className="border border-slate-200 px-3 py-2 font-medium">{r.nm_skpd}</td>
                    <td className="border border-slate-200 px-3 py-2 text-right">{formatNumber(r.jml_transaksi)}</td>
                    <td className="border border-slate-200 px-3 py-2 text-right">{formatNumber(r.terverifikasi)}</td>
                    <td className="border border-slate-200 px-3 py-2 text-right font-bold">{formatRupiah(r.total_nilai)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : jenis === "kib" || jenis === "bi" || jenis === "kir" ? (
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="border border-slate-200 px-3 py-2 text-left">Reg</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">Kode 108</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">Nama Barang</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">UPB</th>
                  <th className="border border-slate-200 px-3 py-2 text-left">Tgl Perolehan</th>
                  <th className="border border-slate-200 px-3 py-2 text-right">Nilai</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="border border-slate-200 px-3 py-1.5 font-mono">{r.no_register}</td>
                    <td className="border border-slate-200 px-3 py-1.5 font-mono">{r.kd_aset108 || r.kd_aset5}</td>
                    <td className="border border-slate-200 px-3 py-1.5 font-medium">{r.nm_barang}</td>
                    <td className="border border-slate-200 px-3 py-1.5">{r.nm_upb}</td>
                    <td className="border border-slate-200 px-3 py-1.5">{formatTanggal(r.tgl_perolehan as string)}</td>
                    <td className="border border-slate-200 px-3 py-1.5 text-right font-bold">{formatRupiah(r.nilai)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-700 uppercase text-[10px]">
                <tr>
                  <th className="border border-slate-200 px-2 py-2 text-left">Thn</th>
                  <th className="border border-slate-200 px-2 py-2 text-left">SKPD / UPB</th>
                  <th className="border border-slate-200 px-2 py-2 text-right">KIB A</th>
                  <th className="border border-slate-200 px-2 py-2 text-right">KIB B</th>
                  <th className="border border-slate-200 px-2 py-2 text-right">KIB C</th>
                  <th className="border border-slate-200 px-2 py-2 text-right">KIB D</th>
                  <th className="border border-slate-200 px-2 py-2 text-right">KIB E</th>
                  <th className="border border-slate-200 px-2 py-2 text-right">KIB F</th>
                  <th className="border border-slate-200 px-2 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="border border-slate-200 px-2 py-1.5 font-mono">{r.tahun}</td>
                    <td className="border border-slate-200 px-2 py-1.5 font-medium">{r.nm_upb}</td>
                    <td className="border border-slate-200 px-2 py-1.5 text-right">{formatRupiah(r.nilai_a)}</td>
                    <td className="border border-slate-200 px-2 py-1.5 text-right">{formatRupiah(r.nilai_b)}</td>
                    <td className="border border-slate-200 px-2 py-1.5 text-right">{formatRupiah(r.nilai_c)}</td>
                    <td className="border border-slate-200 px-2 py-1.5 text-right">{formatRupiah(r.nilai_d)}</td>
                    <td className="border border-slate-200 px-2 py-1.5 text-right">{formatRupiah(r.nilai_e)}</td>
                    <td className="border border-slate-200 px-2 py-1.5 text-right">{formatRupiah(r.nilai_f)}</td>
                    <td className="border border-slate-200 px-2 py-1.5 text-right font-bold text-emerald-800">
                      {formatRupiah(r.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Official Signature Block from tbl_ttd */}
        {ttd.length > 0 && (
          <div className="pt-8 grid grid-cols-2 gap-8 text-center text-xs">
            {ttd.slice(0, 2).map((p) => (
              <div key={p.id} className="space-y-12">
                <div>
                  <div className="text-slate-500">Sipirok, {formatTanggal(new Date())}</div>
                  <div className="font-bold text-slate-900 mt-1">{p.jabatan || "Pejabat Penandatangan"}</div>
                </div>
                <div>
                  <div className="font-bold underline text-slate-900">{p.nama}</div>
                  <div className="text-slate-600">NIP. {p.nip || "-"}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CetakRkbmdDialog
        open={cetakDialogMode !== null}
        onClose={() => setCetakDialogMode(null)}
        mode={cetakDialogMode || "rkbmd"}
        defaultTahun={tahun !== "semua" ? tahun : user.tahun || "2026"}
      />
    </div>
  );
}
