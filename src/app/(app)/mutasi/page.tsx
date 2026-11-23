"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Plus, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { formatTanggal } from "@/lib/format";

const KIBS = ["a", "b", "c", "d", "e", "f"];

export default function MutasiPage() {
  const searchParams = useSearchParams();
  const { user, capability } = useAppContext();
  const [kib, setKib] = useState(searchParams.get("kib") || "b");
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Record<string, string | number | null>[]>([]);
  const [upbs, setUpbs] = useState<{ kd_upb: string; nm_upb: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    no_mutasi: "",
    tgl_mutasi: `${user.tahun}-01-20`,
    kd_upb_lama: user.kd_upb || "",
    kd_upb_baru: "",
    keterangan: "",
  });

  useEffect(() => {
    fetch("/api/reference?type=upbs")
      .then((r) => r.json())
      .then((d) => setUpbs(d.data || []));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/mutasi?mode=mutasi&kib=${kib}`);
    if (res.ok) setRows((await res.json()).rows || []);
    setLoading(false);
  }, [kib]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUpb = upbs.find((u) => u.kd_upb === form.kd_upb_baru);
    const res = await fetch("/api/mutasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "mutasi",
        kib,
        ...form,
        nm_upb_baru: targetUpb?.nm_upb || "",
      }),
    });
    if (res.ok) {
      setOpen(false);
      load();
    } else alert((await res.json()).error || "Gagal menyimpan mutasi");
  };

  const handleVerify = async (noMutasi: string, curStatus: number) => {
    const res = await fetch("/api/mutasi", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "mutasi",
        kib,
        no_mutasi: noMutasi,
        status: curStatus === 1 ? 0 : 1,
      }),
    });
    if (res.ok) load();
    else alert((await res.json()).error || "Gagal verifikasi");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Mutasi Aset & Verifikasi Mutasi (G01–G07)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Usulan pemindahan aset antar SKPD/UPB beserta persetujuan Bidang Aset (G07)
          </p>
        </div>
        {capability.canProposeMutasiHapus && (
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold self-start"
          >
            <Plus className="w-4 h-4" /> Buat Usulan Mutasi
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
            Mutasi KIB {k.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">No. Mutasi & Tgl</th>
                <th className="px-4 py-3 text-left font-semibold">UPB Asal</th>
                <th className="px-4 py-3 text-left font-semibold">UPB Tujuan</th>
                <th className="px-4 py-3 text-left font-semibold">Keterangan</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                {capability.canVerifyMutasi && (
                  <th className="px-4 py-3 text-center font-semibold">Verifikasi G07</th>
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
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Belum ada dokumen mutasi untuk KIB {kib.toUpperCase()}.
                  </td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-slate-900">{r.no_mutasi}</div>
                      <div className="text-[11px] text-slate-500">{formatTanggal(r.tgl_mutasi as string)}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[200px]">
                      <div className="font-medium text-slate-800">{r.nm_upb_lama}</div>
                      <div className="text-[11px] font-mono text-slate-400">{r.kd_upb_lama}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[200px]">
                      <div className="font-medium text-emerald-800">{r.nm_upb_baru}</div>
                      <div className="text-[11px] font-mono text-slate-400">{r.kd_upb_baru}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[220px]">{r.keterangan || "-"}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          Number(r.status) === 1
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {Number(r.status) === 1 ? "Disetujui" : "Usulan"}
                      </span>
                    </td>
                    {capability.canVerifyMutasi && (
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleVerify(String(r.no_mutasi), Number(r.status || 0))}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                            Number(r.status) === 1
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-emerald-600 text-white hover:bg-emerald-700"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {Number(r.status) === 1 ? "Batal" : "Setujui"}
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
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Buat Usulan Mutasi KIB {kib.toUpperCase()}</div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Nomor BAST / Mutasi *</label>
                <input
                  required
                  value={form.no_mutasi}
                  onChange={(e) => setForm({ ...form, no_mutasi: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Tanggal Mutasi</label>
                <input
                  type="date"
                  value={form.tgl_mutasi}
                  onChange={(e) => setForm({ ...form, tgl_mutasi: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">UPB Asal *</label>
                <select
                  required
                  value={form.kd_upb_lama}
                  onChange={(e) => setForm({ ...form, kd_upb_lama: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="">-- Pilih UPB Asal --</option>
                  {upbs.map((u) => (
                    <option key={u.kd_upb} value={u.kd_upb}>
                      {u.kd_upb} — {u.nm_upb}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">UPB Tujuan *</label>
                <select
                  required
                  value={form.kd_upb_baru}
                  onChange={(e) => setForm({ ...form, kd_upb_baru: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="">-- Pilih UPB Tujuan --</option>
                  {upbs.map((u) => (
                    <option key={u.kd_upb} value={u.kd_upb}>
                      {u.kd_upb} — {u.nm_upb}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Keterangan</label>
                <textarea
                  rows={2}
                  value={form.keterangan}
                  onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border">
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">
                  Ajukan Mutasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
