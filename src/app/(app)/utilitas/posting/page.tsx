"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Lock, Unlock } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { formatNumber, formatRupiah } from "@/lib/format";

export default function PostingLaporanPage() {
  const { capability } = useAppContext();
  const [loading, setLoading] = useState(true);
  const [locks, setLocks] = useState<Record<string, string | number | null>[]>([]);
  const [postings, setPostings] = useState<Record<string, string | number | null>[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/utilitas?section=posting");
    if (res.ok) {
      const json = await res.json();
      setLocks(json.locks || []);
      setPostings(json.postings || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleLock = async (skpd: string, tahunLock: string, cur: number) => {
    if (!capability.canPostingLaporan) return;
    await fetch("/api/utilitas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "posting_lock",
        skpd,
        tahun_lock: tahunLock,
        kunci: cur !== 1,
      }),
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Posting Laporan & Penguncian SKPD (U05)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Ringkasan histori posting KIB (`tbl_posting_kib`) & kontrol penguncian input per SKPD/Tahun (`client`)
        </p>
      </div>

      {/* Posting Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {postings.map((p, i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="text-xs font-bold text-emerald-700">Posting KIB Tahun {p.tahun}</div>
            <div className="text-xl font-extrabold text-slate-900 mt-1">
              {formatRupiah(p.total_nilai)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {formatNumber(p.jml_skpd)} SKPD terposting
            </div>
          </div>
        ))}
      </div>

      {/* SKPD Lock Control */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-sm text-slate-900">
          Status Penguncian Input SKPD per Tahun Anggaran
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Tahun</th>
                <th className="px-4 py-3 text-left font-semibold">Kode SKPD</th>
                <th className="px-4 py-3 text-left font-semibold">Nama SKPD</th>
                <th className="px-4 py-3 text-center font-semibold">Status Kunci</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  </td>
                </tr>
              ) : (
                locks.map((l, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono">{l.tahun_lock}</td>
                    <td className="px-4 py-2.5 font-mono">{l.skpd}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{l.nm_unit}</td>
                    <td className="px-4 py-2.5 text-center">
                      <button
                        disabled={!capability.canPostingLaporan}
                        onClick={() =>
                          toggleLock(String(l.skpd), String(l.tahun_lock), Number(l.kunci || 0))
                        }
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold border ${
                          Number(l.kunci) === 1
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {Number(l.kunci) === 1 ? (
                          <>
                            <Lock className="w-3 h-3" /> Terkunci
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3" /> Terbuka
                          </>
                        )}
                      </button>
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
