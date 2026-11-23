"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Search, Trash2, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { DataPagination } from "@/components/DataPagination";

export default function MasterRuanganPage() {
  const { user, capability } = useAppContext();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ total: number; rows: Record<string, string>[] }>({
    total: 0,
    rows: [],
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    kd_upb: user.kd_upb || "",
    kd_ruangan: "",
    nm_ruangan: "",
    penanggungjawab: "",
    nip_penanggungjawab: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ entity: "ruangan", page: String(page), limit: "30" });
    if (q) sp.set("q", q);
    const res = await fetch(`/api/master?${sp.toString()}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [page, q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/master", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "ruangan", ...form }),
    });
    if (res.ok) {
      setOpen(false);
      load();
    } else alert((await res.json()).error || "Gagal menyimpan ruangan");
  };

  const handleDelete = async (kd_upb: string, kd_ruangan: string) => {
    if (!confirm("Hapus data ruangan ini?")) return;
    await fetch(
      `/api/master?entity=ruangan&kd_upb=${encodeURIComponent(kd_upb)}&kd_ruangan=${encodeURIComponent(kd_ruangan)}`,
      { method: "DELETE" }
    );
    load();
  };

  const canWrite = capability.canWriteMaster || capability.canWriteKib;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Master Ruangan (A07)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar ruangan & penanggung jawab untuk Kartu Inventaris Ruangan (KIR)
          </p>
        </div>
        {canWrite && (
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold self-start"
          >
            <Plus className="w-4 h-4" /> Tambah Ruangan
          </button>
        )}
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
            placeholder="Cari kode ruangan, nama ruangan, penanggungjawab..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">UPB</th>
                <th className="px-4 py-3 text-left font-semibold">Kode Ruangan</th>
                <th className="px-4 py-3 text-left font-semibold">Nama Ruangan</th>
                <th className="px-4 py-3 text-left font-semibold">Penanggung Jawab</th>
                {canWrite && <th className="px-4 py-3 text-center font-semibold">Aksi</th>}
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
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{r.nm_upb}</div>
                      <div className="text-[11px] font-mono text-slate-400">{r.kd_upb}</div>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">{r.kd_ruangan}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{r.nm_ruangan}</td>
                    <td className="px-4 py-3">
                      <div>{r.penanggungjawab || "-"}</div>
                      <div className="text-[11px] text-slate-400">{r.nip_penanggungjawab}</div>
                    </td>
                    {canWrite && (
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleDelete(r.kd_upb, r.kd_ruangan)}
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
        <DataPagination page={page} limit={30} total={data.total} onPageChange={setPage} />
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Tambah Ruangan</div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3 text-xs">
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
                <label className="block font-semibold mb-1">Kode Ruangan *</label>
                <input
                  required
                  value={form.kd_ruangan}
                  onChange={(e) => setForm({ ...form, kd_ruangan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Nama Ruangan *</label>
                <input
                  required
                  value={form.nm_ruangan}
                  onChange={(e) => setForm({ ...form, nm_ruangan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Penanggung Jawab</label>
                <input
                  value={form.penanggungjawab}
                  onChange={(e) => setForm({ ...form, penanggungjawab: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">NIP</label>
                <input
                  value={form.nip_penanggungjawab}
                  onChange={(e) => setForm({ ...form, nip_penanggungjawab: e.target.value })}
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
