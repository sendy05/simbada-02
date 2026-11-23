"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Search, Trash2, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";

export default function PenandatangananPage() {
  const { user, capability } = useAppContext();
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Record<string, string | number | null>[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    kd_upb: user.kd_upb || "",
    nip: "",
    nama: "",
    jabatan: "",
    pangkat: "",
    kode: "PA",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ section: "ttd" });
    if (q) sp.set("q", q);
    const res = await fetch(`/api/utilitas?${sp.toString()}`);
    if (res.ok) setRows((await res.json()).rows || []);
    setLoading(false);
  }, [q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/utilitas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "ttd", ...form }),
    });
    if (res.ok) {
      setOpen(false);
      load();
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus penandatangan ini?")) return;
    await fetch(`/api/utilitas?section=ttd&id=${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Penandatanganan Laporan (U04)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar Pejabat Pengguna Barang, Kuasa Pengguna Barang & Pengurus Barang (`tbl_ttd`)
          </p>
        </div>
        {!capability.isReadOnly && (
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold self-start"
          >
            <Plus className="w-4 h-4" /> Tambah Pejabat
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama, NIP, jabatan, atau UPB..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">UPB / SKPD</th>
                <th className="px-4 py-3 text-left font-semibold">Nama & NIP</th>
                <th className="px-4 py-3 text-left font-semibold">Jabatan</th>
                <th className="px-4 py-3 text-left font-semibold">Pangkat / Kode</th>
                {!capability.isReadOnly && <th className="px-4 py-3 text-center font-semibold">Aksi</th>}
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
                rows.map((r) => (
                  <tr key={String(r.id)} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{r.nm_upb}</div>
                      <div className="text-[11px] font-mono text-slate-400">{r.kd_upb}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{r.nama}</div>
                      <div className="text-[11px] font-mono text-slate-500">{r.nip || "-"}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.jabatan || "-"}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {r.pangkat || "-"} ({r.kode || "-"})
                    </td>
                    {!capability.isReadOnly && (
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleDelete(Number(r.id))}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
              <div className="font-bold text-sm">Tambah Pejabat Penandatangan</div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Kode UPB *</label>
                <input
                  required
                  value={form.kd_upb}
                  onChange={(e) => setForm({ ...form, kd_upb: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Nama Pejabat *</label>
                <input
                  required
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">NIP</label>
                <input
                  value={form.nip}
                  onChange={(e) => setForm({ ...form, nip: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Jabatan</label>
                <input
                  value={form.jabatan}
                  onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Pangkat / Golongan</label>
                <input
                  value={form.pangkat}
                  onChange={(e) => setForm({ ...form, pangkat: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border">
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
