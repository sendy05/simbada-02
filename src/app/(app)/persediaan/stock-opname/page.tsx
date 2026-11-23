"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { DataPagination } from "@/components/DataPagination";
import { formatNumber, formatRupiah, formatTanggal } from "@/lib/format";

export default function StockOpnamePage() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(searchParams.get("tab") || "stock_opname");
  const [q, setQ] = useState("");
  const [tahun, setTahun] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    total: number;
    totalNilai: number;
    rows: Record<string, string | number | null>[];
  }>({ total: 0, totalNilai: 0, rows: [] });

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ jenis: tab, page: String(page), limit: "25" });
    if (q) sp.set("q", q);
    if (tahun) sp.set("tahun", tahun);
    const res = await fetch(`/api/persediaan?${sp.toString()}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [tab, page, q, tahun]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Stock Opname, Saldo Awal & Non-APBD (M04 / M07)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {formatNumber(data.total)} baris • Nilai{" "}
          <span className="font-bold text-emerald-700">{formatRupiah(data.totalNilai)}</span>
        </p>
      </div>

      <div className="flex gap-2">
        {[
          { id: "stock_opname", label: "Stock Opname (1,1 Juta Mutasi)" },
          { id: "saldo_awal", label: "Input Saldo Awal" },
          { id: "non_apbd", label: "Penerimaan Non APBD" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              tab === t.id
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:border-emerald-400"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari no. bukti, kode barang, nama barang, SKPD..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        {tab !== "non_apbd" && (
          <select
            value={tahun}
            onChange={(e) => {
              setTahun(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="">Semua Tahun</option>
            {["2026", "2025", "2024", "2023", "2022"].map((y) => (
              <option key={y} value={y}>
                Tahun {y}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              {tab === "stock_opname" ? (
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Bukti & Tgl</th>
                  <th className="px-4 py-3 text-left font-semibold">SKPD</th>
                  <th className="px-4 py-3 text-left font-semibold">Barang Persediaan</th>
                  <th className="px-4 py-3 text-right font-semibold">Awal</th>
                  <th className="px-4 py-3 text-right font-semibold">Masuk</th>
                  <th className="px-4 py-3 text-right font-semibold">Keluar</th>
                  <th className="px-4 py-3 text-right font-semibold">Harga Satuan</th>
                </tr>
              ) : (
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Nomor & Tgl</th>
                  <th className="px-4 py-3 text-left font-semibold">SKPD</th>
                  <th className="px-4 py-3 text-left font-semibold">Barang</th>
                  <th className="px-4 py-3 text-right font-semibold">Qty</th>
                  <th className="px-4 py-3 text-right font-semibold">Harga</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  </td>
                </tr>
              ) : tab === "stock_opname" ? (
                data.rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold">{r.no_bukti || "-"}</div>
                      <div className="text-[11px] text-slate-500">{formatTanggal(r.tgl_bukti as string)}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[200px] truncate">{r.nm_skpd || r.kd_skpd}</td>
                    <td className="px-4 py-3 max-w-[240px]">
                      <div className="font-semibold text-slate-900 line-clamp-1">{r.nm_barang}</div>
                      <div className="text-[11px] font-mono text-slate-400">{r.kd_barang}</div>
                    </td>
                    <td className="px-4 py-3 text-right">{r.jml_awal || 0}</td>
                    <td className="px-4 py-3 text-right text-emerald-700 font-semibold">{r.jml_masuk || 0}</td>
                    <td className="px-4 py-3 text-right text-rose-600 font-semibold">{r.jml_keluar || 0}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatRupiah(r.harga_satuan)}</td>
                  </tr>
                ))
              ) : (
                data.rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold">{r.nomor || r.no_bukti}</div>
                      <div className="text-[11px] text-slate-500">{formatTanggal(r.tgl as string)}</div>
                    </td>
                    <td className="px-4 py-3 font-mono">{r.kd_skpd}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{r.nm_brg}</div>
                      <div className="text-[11px] text-slate-500">{r.keterangan}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.jumlah} {r.satuan}
                    </td>
                    <td className="px-4 py-3 text-right">{formatRupiah(r.harga)}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatRupiah(r.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <DataPagination page={page} limit={25} total={data.total} onPageChange={setPage} />
      </div>
    </div>
  );
}
