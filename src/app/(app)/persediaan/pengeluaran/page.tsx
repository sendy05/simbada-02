"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, Loader2, Plus, Search, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { DataPagination } from "@/components/DataPagination";
import { formatNumber, formatRupiah, formatTanggal } from "@/lib/format";

interface KeluarRow {
  no_op: string;
  no_bukti: string;
  tgl_bukti: string;
  kd_skpd: string;
  nm_skpd: string;
  penerima: string;
  ket: string;
  total: string;
  kd_bku: number;
}

export default function PengeluaranPersediaanPage() {
  const { user, capability } = useAppContext();
  const [q, setQ] = useState("");
  const [tahun, setTahun] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ total: number; totalNilai: number; rows: KeluarRow[] }>({
    total: 0,
    totalNilai: 0,
    rows: [],
  });
  const [detailRow, setDetailRow] = useState<KeluarRow | null>(null);
  const [items, setItems] = useState<Record<string, string>[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    no_bukti: "",
    tgl_bukti: `${user.tahun}-01-20`,
    penerima: "",
    ket: "",
    nm_barang: "",
    kd_barang: "",
    jumlah: "1",
    nilai: "0",
    satuan: "Rim",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ jenis: "pengeluaran", page: String(page), limit: "25" });
    if (q) sp.set("q", q);
    if (tahun) sp.set("tahun", tahun);
    const res = await fetch(`/api/persediaan?${sp.toString()}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [page, q, tahun]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (row: KeluarRow) => {
    setDetailRow(row);
    const res = await fetch(`/api/persediaan?jenis=detail_keluar&no_bukti=${encodeURIComponent(row.no_bukti)}`);
    if (res.ok) setItems((await res.json()).rows || []);
  };

  const toggleVerify = async (row: KeluarRow) => {
    const res = await fetch("/api/persediaan", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jenis: "pengeluaran",
        no_bukti: row.no_bukti,
        kd_bku: Number(row.kd_bku) === 1 ? 0 : 1,
      }),
    });
    if (res.ok) load();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/persediaan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jenis: "pengeluaran",
        no_bukti: form.no_bukti,
        tgl_bukti: form.tgl_bukti,
        penerima: form.penerima,
        ket: form.ket,
        items: [
          {
            kd_barang: form.kd_barang,
            nm_barang: form.nm_barang,
            jumlah: Number(form.jumlah),
            nilai: Number(form.nilai),
            satuan: form.satuan,
          },
        ],
      }),
    });
    if (res.ok) {
      setCreateOpen(false);
      load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Pengeluaran & Distribusi Barang (M02 / M03 / M08)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatNumber(data.total)} dokumen • Total{" "}
            <span className="font-bold text-emerald-700">{formatRupiah(data.totalNilai)}</span>
          </p>
        </div>
        {capability.canWritePersediaan && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold self-start"
          >
            <Plus className="w-4 h-4" /> Input Pengeluaran
          </button>
        )}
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
            placeholder="Cari no. bukti, SKPD, penerima, uraian..."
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
                <th className="px-4 py-3 text-left font-semibold">SKPD & Penerima</th>
                <th className="px-4 py-3 text-left font-semibold">Keterangan</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 text-center font-semibold">Verifikasi</th>
                <th className="px-4 py-3 text-center font-semibold">Aksi</th>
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
                data.rows.map((r, idx) => (
                  <tr key={`${r.no_bukti}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold">{r.no_bukti}</div>
                      <div className="text-[11px] text-slate-500">{formatTanggal(r.tgl_bukti)}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[230px]">
                      <div className="font-medium text-slate-900 line-clamp-1">{r.nm_skpd || r.kd_skpd}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-1">{r.penerima || "-"}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[260px] text-slate-700 line-clamp-2">{r.ket || "-"}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatRupiah(r.total)}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          Number(r.kd_bku) === 1
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {Number(r.kd_bku) === 1 ? "Disalurkan" : "Draft"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => openDetail(r)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> Rincian
                        </button>
                        {(capability.canVerifyPenyaluran || capability.canWritePersediaan) && (
                          <button
                            onClick={() => toggleVerify(r)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {Number(r.kd_bku) === 1 ? "Batal" : "Verifikasi PPB"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <DataPagination page={page} limit={25} total={data.total} onPageChange={setPage} />
      </div>

      {detailRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Rincian Pengeluaran: {detailRow.no_bukti}</div>
              <button onClick={() => setDetailRow(null)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                  <tr>
                    <th className="px-3 py-2 text-left">Barang</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Harga</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-semibold">{it.nm_barang}</td>
                      <td className="px-3 py-2 text-right">
                        {it.jumlah} {it.satuan}
                      </td>
                      <td className="px-3 py-2 text-right">{formatRupiah(it.nilai)}</td>
                      <td className="px-3 py-2 text-right font-bold">{formatRupiah(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Input Pengeluaran / Distribusi Barang</div>
              <button onClick={() => setCreateOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">No. Bukti *</label>
                  <input
                    required
                    value={form.no_bukti}
                    onChange={(e) => setForm({ ...form, no_bukti: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={form.tgl_bukti}
                    onChange={(e) => setForm({ ...form, tgl_bukti: e.target.value })}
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
                  <label className="block font-semibold mb-1">Harga Satuan</label>
                  <input
                    type="number"
                    value={form.nilai}
                    onChange={(e) => setForm({ ...form, nilai: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Penerima</label>
                  <input
                    value={form.penerima}
                    onChange={(e) => setForm({ ...form, penerima: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border">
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
