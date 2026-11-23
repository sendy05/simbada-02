"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { DataPagination } from "@/components/DataPagination";
import { formatNumber, formatRupiah, formatTanggal } from "@/lib/format";

interface PengadaanRow {
  no_bukti: string;
  tgl_bukti: string;
  keterangan: string;
  total: string;
  status: string;
  kd_skpd: string;
  nm_skpd: string;
  kd_rek5: string;
  nm_rek5: string;
}

export default function DaftarPengadaanPage() {
  const [q, setQ] = useState("");
  const [tahun, setTahun] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ total: number; totalNilai: number; rows: PengadaanRow[] }>({
    total: 0,
    totalNilai: 0,
    rows: [],
  });

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ mode: "daftar", page: String(page), limit: "25" });
    if (q) sp.set("q", q);
    if (tahun) sp.set("tahun", tahun);
    const res = await fetch(`/api/pengadaan?${sp.toString()}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [page, q, tahun]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Pengadaan Barang (D01)</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {formatNumber(data.total)} dokumen • Total{" "}
          <span className="font-bold text-emerald-700">{formatRupiah(data.totalNilai)}</span>
        </p>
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
            placeholder="Cari no. bukti, SKPD, uraian..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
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
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">No. Bukti & Tgl</th>
                <th className="px-4 py-3 text-left font-semibold">SKPD</th>
                <th className="px-4 py-3 text-left font-semibold">Rekening</th>
                <th className="px-4 py-3 text-left font-semibold">Uraian</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  </td>
                </tr>
              ) : (
                data.rows.map((r, i) => (
                  <tr key={`${r.no_bukti}-${i}`} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold">{r.no_bukti}</div>
                      <div className="text-[11px] text-slate-500">{formatTanggal(r.tgl_bukti)}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{r.nm_skpd || r.kd_skpd}</td>
                    <td className="px-4 py-3 text-slate-600">{r.nm_rek5 || r.kd_rek5}</td>
                    <td className="px-4 py-3 text-slate-700 max-w-[300px]">{r.keterangan}</td>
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
