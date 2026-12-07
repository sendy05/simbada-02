"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Printer, Search, Trash2, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { CetakRkbmdDialog } from "@/components/CetakRkbmdDialog";
import { DataPagination } from "@/components/DataPagination";
import { formatNumber, formatRupiah, formatTanggal } from "@/lib/format";

export function PerencanaanView({ jenis }: { jenis: "rkbmd" | "rkpbmd" }) {
  const { user, capability } = useAppContext();
  const [q, setQ] = useState("");
  const [tahun, setTahun] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    total: number;
    totalNilai: number;
    rows: Record<string, string | number | null>[];
  }>({ total: 0, totalNilai: 0, rows: [] });

  const [open, setOpen] = useState(false);
  const [openCetakRkbmd, setOpenCetakRkbmd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    tgl: `${user.tahun}-01-15`,
    kd_barang: "",
    nm_barang: "",
    nm_kegiatan: "",
    nm_rekening: "",
    merk: "",
    jumlah: "1",
    harga: "0",
    satuan: "Unit",
    keterangan: "",
    kondisi: "Kurang Baik",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ jenis, page: String(page), limit: "25" });
    if (q) sp.set("q", q);
    if (tahun) sp.set("tahun", tahun);
    const res = await fetch(`/api/perencanaan?${sp.toString()}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [jenis, page, q, tahun]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/perencanaan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, jenis }),
    });
    setSaving(false);
    if (res.ok) {
      setOpen(false);
      load();
    } else alert((await res.json()).error || "Gagal menyimpan");
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus usulan perencanaan ini?")) return;
    const res = await fetch(`/api/perencanaan?jenis=${jenis}&id=${id}`, { method: "DELETE" });
    if (res.ok) load();
  };

  const title =
    jenis === "rkbmd"
      ? "RKBMD — Rencana Kebutuhan Pengadaan BMD (C01)"
      : "RKPBMD — Rencana Kebutuhan Pemeliharaan BMD (C02)";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{title}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatNumber(data.total)} usulan • Total Anggaran{" "}
            <span className="font-bold text-emerald-700">{formatRupiah(data.totalNilai)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          {jenis === "rkbmd" && (
            <button
              type="button"
              onClick={() => setOpenCetakRkbmd(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Cetak R.K.B.M.D
            </button>
          )}
          {capability.canWritePerencanaan && (
            <button
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" /> Tambah Usulan {jenis.toUpperCase()}
            </button>
          )}
        </div>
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
            placeholder="Cari nama barang, kode barang, kegiatan, rekening..."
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
          {["2027", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017"].map((y) => (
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
                <th className="px-4 py-3 text-left font-semibold">Tanggal & UPB</th>
                <th className="px-4 py-3 text-left font-semibold">Barang & Kegiatan</th>
                <th className="px-4 py-3 text-right font-semibold">Volume</th>
                <th className="px-4 py-3 text-right font-semibold">Harga Satuan</th>
                <th className="px-4 py-3 text-right font-semibold">Jumlah Anggaran</th>
                {capability.canWritePerencanaan && (
                  <th className="px-4 py-3 text-center font-semibold">Aksi</th>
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
                data.rows.map((r) => (
                  <tr key={String(r.id)} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 align-top max-w-[200px]">
                      <div className="font-medium text-slate-900 line-clamp-1">{r.nm_upb || r.kd_upb}</div>
                      <div className="text-[11px] text-slate-500">{formatTanggal(r.tgl as string)}</div>
                    </td>
                    <td className="px-4 py-3 align-top max-w-[300px]">
                      <div className="font-semibold text-slate-900">{r.nm_barang}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-1">{r.nm_kegiatan || r.keterangan}</div>
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      {r.jumlah} {r.satuan}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      {formatRupiah(r.harga)}
                    </td>
                    <td className="px-4 py-3 align-top text-right font-bold whitespace-nowrap">
                      {formatRupiah(Number(r.jumlah || 0) * Number(r.harga || 0))}
                    </td>
                    {capability.canWritePerencanaan && (
                      <td className="px-4 py-3 align-top text-center">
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
        <DataPagination page={page} limit={25} total={data.total} onPageChange={setPage} />
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Tambah Usulan {jenis.toUpperCase()}</div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Tanggal Usulan</label>
                  <input
                    type="date"
                    value={form.tgl}
                    onChange={(e) => setForm({ ...form, tgl: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kode Barang</label>
                  <input
                    value={form.kd_barang}
                    onChange={(e) => setForm({ ...form, kd_barang: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama Barang *</label>
                  <input
                    required
                    value={form.nm_barang}
                    onChange={(e) => setForm({ ...form, nm_barang: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama Kegiatan</label>
                  <input
                    value={form.nm_kegiatan}
                    onChange={(e) => setForm({ ...form, nm_kegiatan: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Jumlah</label>
                  <input
                    type="number"
                    value={form.jumlah}
                    onChange={(e) => setForm({ ...form, jumlah: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Harga Satuan (Rp)</label>
                  <input
                    type="number"
                    value={form.harga}
                    onChange={(e) => setForm({ ...form, harga: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Keterangan</label>
                  <textarea
                    rows={2}
                    value={form.keterangan}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {jenis === "rkbmd" && (
        <CetakRkbmdDialog
          open={openCetakRkbmd}
          onClose={() => setOpenCetakRkbmd(false)}
          defaultTahun={tahun || user.tahun || "2026"}
        />
      )}
    </div>
  );
}
