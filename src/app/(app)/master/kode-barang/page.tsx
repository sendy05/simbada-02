"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { DataPagination } from "@/components/DataPagination";
import { formatRupiah } from "@/lib/format";

const TABS = [
  { id: "akun1", label: "Golongan (B01)" },
  { id: "akun2", label: "Bidang (B02)" },
  { id: "akun3", label: "Kelompok (B03)" },
  { id: "akun4", label: "Sub Kelompok (B04)" },
  { id: "akun5", label: "Daftar Barang Aset (B05)" },
  { id: "rek108", label: "Kodefikasi Permendagri 108" },
  { id: "akun8", label: "Standar Harga (SSH/Akun 8)" },
];

export default function MasterKodeBarangPage() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState(searchParams.get("tab") || "akun5");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ total: number; rows: Record<string, string | number | null>[] }>({
    total: 0,
    rows: [],
  });

  useEffect(() => {
    setLoading(true);
    const sp = new URLSearchParams({ entity: tab, page: String(page), limit: "30" });
    if (q) sp.set("q", q);
    fetch(`/api/master?${sp.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      });
  }, [tab, page, q]);

  const cols = data.rows[0] ? Object.keys(data.rows[0]) : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Master Kodefikasi Barang Aset & Standar Harga (B01–B05)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Mapping kode aset 17/108 Permendagri beserta 7.830 katalog Standar Harga Barang (`ms_akun8`)
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
              tab === t.id
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:border-emerald-400"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari kode barang, nama barang, spesifikasi..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                {cols.map((c) => (
                  <th key={c} className="px-4 py-3 text-left font-semibold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={Math.max(cols.length, 3)} className="py-12 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  </td>
                </tr>
              ) : (
                data.rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    {cols.map((c) => (
                      <td key={c} className="px-4 py-2.5 text-slate-700">
                        {c === "harga" ? formatRupiah(r[c]) : r[c] ?? "-"}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {(tab === "akun5" || tab === "akun8") && (
          <DataPagination page={page} limit={30} total={data.total} onPageChange={setPage} />
        )}
      </div>
    </div>
  );
}
