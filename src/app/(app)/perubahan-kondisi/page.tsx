"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { DataPagination } from "@/components/DataPagination";
import { formatKondisi, formatRupiah } from "@/lib/format";

export default function PerubahanKondisiPage() {
  const searchParams = useSearchParams();
  const { capability } = useAppContext();
  const [kib, setKib] = useState(searchParams.get("kib") || "b");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ total: number; rows: Record<string, string | number | null>[] }>({
    total: 0,
    rows: [],
  });

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ page: String(page), limit: "25", status: "aktif" });
    if (q) sp.set("q", q);
    const res = await fetch(`/api/kib/${kib}?${sp.toString()}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [kib, page, q]);

  useEffect(() => {
    load();
  }, [load]);

  const changeKondisi = async (id: number, nextKondisi: string) => {
    const res = await fetch(`/api/kib/${kib}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        kondisi: kib === "b" ? Number(nextKondisi) : nextKondisi,
        tgl_ubah_kondisi: new Date().toISOString().slice(0, 10),
      }),
    });
    if (res.ok) load();
    else alert((await res.json()).error || "Gagal mengubah kondisi");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Perubahan Kondisi Aset (N01–N04)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Pembaruan status kondisi fisik aset (Baik / Kurang Baik / Rusak Berat) untuk KIB B, C, D, dan E
        </p>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        {[
          { id: "b", label: "KIB B • Peralatan & Mesin" },
          { id: "c", label: "KIB C • Gedung & Bangunan" },
          { id: "d", label: "KIB D • Jalan & Jaringan" },
          { id: "e", label: "KIB E • Aset Tetap Lainnya" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setKib(t.id);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
              kib === t.id
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:border-emerald-400"
            }`}
          >
            {t.label}
          </button>
        ))}

        <div className="relative ml-auto min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari barang / nopol / lokasi..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Kode & Nama Barang</th>
                <th className="px-4 py-3 text-left font-semibold">UPB</th>
                <th className="px-4 py-3 text-right font-semibold">Nilai</th>
                <th className="px-4 py-3 text-center font-semibold">Kondisi Saat Ini</th>
                {capability.canWriteKib && (
                  <th className="px-4 py-3 text-center font-semibold">Ubah Kondisi</th>
                )}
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
                data.rows.map((r) => {
                  const k = formatKondisi(r.kondisi as string);
                  return (
                    <tr key={String(r.id)} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{r.nm_barang}</div>
                        <div className="text-[11px] font-mono text-slate-400">{r.kd_aset108 || r.kd_aset5}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{r.nm_upb || r.kd_upb}</td>
                      <td className="px-4 py-3 text-right font-bold">{formatRupiah(r.nilai)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${k.color}`}>
                          {k.label}
                        </span>
                      </td>
                      {capability.canWriteKib && (
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex gap-1">
                            {[
                              { val: "1", label: "Baik", cls: "hover:bg-emerald-50 text-emerald-700 border-emerald-200" },
                              { val: "2", label: "Kurang Baik", cls: "hover:bg-amber-50 text-amber-700 border-amber-200" },
                              { val: "3", label: "Rusak Berat", cls: "hover:bg-rose-50 text-rose-700 border-rose-200" },
                            ].map((opt) => (
                              <button
                                key={opt.val}
                                onClick={() => changeKondisi(Number(r.id), opt.val)}
                                className={`px-2 py-1 rounded-lg border text-[11px] font-semibold ${opt.cls}`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <DataPagination page={page} limit={25} total={data.total} onPageChange={setPage} />
      </div>
    </div>
  );
}
