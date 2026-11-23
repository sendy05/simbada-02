"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Plus, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { formatTanggal } from "@/lib/format";

const KIBS = ["a", "b", "c", "d", "e", "f"];

export default function PenghapusanPage() {
  const searchParams = useSearchParams();
  const { user, capability } = useAppContext();
  const [kib, setKib] = useState(searchParams.get("kib") || "b");
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Record<string, string | number | null>[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    no_hapus: "",
    tgl_usulan: `${user.tahun}-01-20`,
    keterangan: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/mutasi?mode=hapus&kib=${kib}`);
    if (res.ok) setRows((await res.json()).rows || []);
    setLoading(false);
  }, [kib]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/mutasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "hapus", kib, ...form }),
    });
    if (res.ok) {
      setOpen(false);
      load();
    } else alert((await res.json()).error || "Gagal membuat usulan penghapusan");
  };

  const handleApprove = async (noHapus: string, curStatus: number) => {
    const res = await fetch("/api/mutasi", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "hapus",
        kib,
        no_hapus: noHapus,
        status: curStatus === 1 ? 0 : 1,
      }),
    });
    if (res.ok) load();
    else alert((await res.json()).error || "Gagal memproses");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Usulan & SK Penghapusan BMD (F01–F09 / O01–O04)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pengajuan usulan penghapusan oleh SKPD dan pengesahan SK Penghapusan oleh Bidang Aset / Admin
          </p>
        </div>
        {capability.canProposeMutasiHapus && (
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold self-start"
          >
            <Plus className="w-4 h-4" /> Buat Usulan Penghapusan
          </button>
        )}
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {KIBS.map((k) => (
          <button
            key={k}
            onClick={() => setKib(k)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              kib === k
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:border-emerald-400"
            }`}
          >
            KIB {k.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">No. SK / Usulan</th>
                <th className="px-4 py-3 text-left font-semibold">Tgl Usulan / Hapus</th>
                <th className="px-4 py-3 text-left font-semibold">UPB / SKPD</th>
                <th className="px-4 py-3 text-left font-semibold">Keterangan</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                {capability.canApproveHapus && (
                  <th className="px-4 py-3 text-center font-semibold">Pengesahan</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  </td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">{r.no_hapus}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>Usul: {formatTanggal(r.tgl_usulan as string)}</div>
                      {r.tgl_hapus && (
                        <div className="text-[11px] text-emerald-700">
                          SK: {formatTanggal(r.tgl_hapus as string)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{r.nm_upb}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-[260px]">{r.keterangan || "-"}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          Number(r.status) === 1
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {Number(r.status) === 1 ? "Disahkan (Hapus)" : "Usulan"}
                      </span>
                    </td>
                    {capability.canApproveHapus && (
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleApprove(String(r.no_hapus), Number(r.status || 0))}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {Number(r.status) === 1 ? "Batalkan" : "Sahkan SK"}
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Usulan Penghapusan KIB {kib.toUpperCase()}</div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Nomor Surat Usulan / SK *</label>
                <input
                  required
                  value={form.no_hapus}
                  onChange={(e) => setForm({ ...form, no_hapus: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Tanggal Usulan</label>
                <input
                  type="date"
                  value={form.tgl_usulan}
                  onChange={(e) => setForm({ ...form, tgl_usulan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Alasan / Keterangan</label>
                <textarea
                  rows={3}
                  value={form.keterangan}
                  onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border">
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-rose-600 text-white font-bold">
                  Simpan Usulan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
