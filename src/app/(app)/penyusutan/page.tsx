"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { formatRupiah, formatRupiahShort } from "@/lib/format";

export default function PenyusutanPage() {
  const [tahun, setTahun] = useState("");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    availableYears: string[];
    summary: { nilaiPerolehan: number; beban: number; akumulasi: number; nilaiBuku: number };
    rows: Record<string, string | number | null>[];
  }>({
    availableYears: [],
    summary: { nilaiPerolehan: 0, beban: 0, akumulasi: 0, nilaiBuku: 0 },
    rows: [],
  });

  useEffect(() => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (tahun) sp.set("tahun", tahun);
    fetch(`/api/penyusutan?${sp.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      });
  }, [tahun]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Daftar & Rekapitulasi Penyusutan Aset Tetap (K01 / K02)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Sumber: <code className="font-mono">tbl_posting_penyusutan</code> — Nilai Perolehan, Beban, Akumulasi & Nilai Buku
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={tahun}
            onChange={(e) => setTahun(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="">Semua Tahun</option>
            {data.availableYears.map((y) => (
              <option key={y} value={y}>
                Tahun {y}
              </option>
            ))}
          </select>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" /> Cetak
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Nilai Perolehan", val: data.summary.nilaiPerolehan, color: "text-slate-900" },
          { label: "Beban Penyusutan", val: data.summary.beban, color: "text-amber-700" },
          { label: "Akumulasi Penyusutan", val: data.summary.akumulasi, color: "text-rose-700" },
          { label: "Nilai Buku Akhir", val: data.summary.nilaiBuku, color: "text-emerald-700" },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="text-[11px] font-semibold uppercase text-slate-500">{c.label}</div>
            <div className={`text-xl font-extrabold mt-1 ${c.color}`}>{formatRupiahShort(c.val)}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{formatRupiah(c.val)}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden print-area">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Tahun</th>
                <th className="px-4 py-3 text-left font-semibold">SKPD / UPB</th>
                <th className="px-4 py-3 text-left font-semibold">Golongan Aset</th>
                <th className="px-4 py-3 text-right font-semibold">Nilai Perolehan</th>
                <th className="px-4 py-3 text-right font-semibold">Beban</th>
                <th className="px-4 py-3 text-right font-semibold">Akumulasi</th>
                <th className="px-4 py-3 text-right font-semibold">Nilai Buku</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  </td>
                </tr>
              ) : (
                data.rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono">{r.tahun}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{r.nm_upb}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {r.kd_aset} — {r.nm_aset}
                    </td>
                    <td className="px-4 py-3 text-right">{formatRupiah(r.nilai_perolehan)}</td>
                    <td className="px-4 py-3 text-right text-amber-700">{formatRupiah(r.beban)}</td>
                    <td className="px-4 py-3 text-right text-rose-700">{formatRupiah(r.akumulasi)}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">
                      {formatRupiah(r.nilai_buku)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
