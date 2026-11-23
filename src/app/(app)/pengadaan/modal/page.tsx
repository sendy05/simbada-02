"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, Loader2, Plus, Search, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { DataPagination } from "@/components/DataPagination";
import { formatNumber, formatRupiah, formatTanggal } from "@/lib/format";

interface ModalHeaderRow {
  no_bukti: string;
  tgl_bukti: string;
  no_sp2d: string;
  ket: string;
  kd_skpd: string;
  nm_skpd: string;
  total: string;
  kd_bku: number;
  rekanan: string;
  pptk: string;
  kpa: string;
}

interface ModalDetailRow {
  kd_barang: string;
  nm_barang: string;
  kd_rek5: string;
  nm_rek5: string;
  jumlah: string;
  nilai: string;
  total: string;
  merk: string;
  satuan: string;
}

export default function BelanjaModalPage() {
  const { user, capability } = useAppContext();
  const [q, setQ] = useState("");
  const [tahun, setTahun] = useState("");
  const [kdBku, setKdBku] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ total: number; totalNilai: number; rows: ModalHeaderRow[] }>({
    total: 0,
    totalNilai: 0,
    rows: [],
  });

  const [detailTarget, setDetailTarget] = useState<ModalHeaderRow | null>(null);
  const [detailItems, setDetailItems] = useState<ModalDetailRow[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    no_bukti: "",
    tgl_bukti: `${user.tahun}-01-15`,
    no_sp2d: "",
    rekanan: "",
    pptk: "",
    ket: "",
    nm_barang: "",
    kd_barang: "",
    jumlah: "1",
    nilai: "0",
    satuan: "Unit",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ mode: "modal", page: String(page), limit: "25" });
    if (q) sp.set("q", q);
    if (tahun) sp.set("tahun", tahun);
    if (kdBku) sp.set("kd_bku", kdBku);
    const res = await fetch(`/api/pengadaan?${sp.toString()}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [page, q, tahun, kdBku]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openDetail = async (row: ModalHeaderRow) => {
    setDetailTarget(row);
    setDetailLoading(true);
    const res = await fetch(`/api/pengadaan?mode=detail&no_bukti=${encodeURIComponent(row.no_bukti)}`);
    if (res.ok) {
      const json = await res.json();
      setDetailItems(json.rows || []);
    }
    setDetailLoading(false);
  };

  const toggleVerify = async (row: ModalHeaderRow) => {
    const nextVal = Number(row.kd_bku) === 1 ? 0 : 1;
    const res = await fetch("/api/pengadaan", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ no_bukti: row.no_bukti, kd_bku: nextVal }),
    });
    if (res.ok) loadData();
    else {
      const err = await res.json();
      alert(err.error || "Gagal memverifikasi");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/pengadaan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        no_bukti: form.no_bukti,
        tgl_bukti: form.tgl_bukti,
        no_sp2d: form.no_sp2d,
        rekanan: form.rekanan,
        pptk: form.pptk,
        ket: form.ket,
        items: [
          {
            kd_barang: form.kd_barang,
            nm_barang: form.nm_barang || form.ket,
            jumlah: Number(form.jumlah || 1),
            nilai: Number(form.nilai || 0),
            satuan: form.satuan,
          },
        ],
      }),
    });
    setSaving(false);
    if (res.ok) {
      setCreateOpen(false);
      loadData();
    } else {
      const err = await res.json();
      alert(err.error || "Gagal menyimpan pengadaan");
    }
  };

  const canVerify = capability.canVerifyMutasi || capability.canVerifySpm1 || capability.canPostingLaporan;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Pengadaan Belanja Modal (D02)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatNumber(data.total)} transaksi • Total{" "}
            <span className="font-bold text-emerald-700">{formatRupiah(data.totalNilai)}</span>
          </p>
        </div>
        {capability.canWritePengadaan && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs self-start"
          >
            <Plus className="w-4 h-4" /> Input Belanja Modal
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari no. bukti, SP2D, SKPD, rekanan, uraian..."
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
          {["2026", "2025", "2024", "2023", "2022", "2021"].map((y) => (
            <option key={y} value={y}>
              Tahun {y}
            </option>
          ))}
        </select>
        <select
          value={kdBku}
          onChange={(e) => {
            setKdBku(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="">Semua Status BKU</option>
          <option value="1">Terverifikasi BKU</option>
          <option value="0">Belum Verifikasi</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">No. Bukti & Tgl</th>
                <th className="px-4 py-3 text-left font-semibold">SKPD & Rekanan</th>
                <th className="px-4 py-3 text-left font-semibold">Uraian Belanja Modal</th>
                <th className="px-4 py-3 text-right font-semibold">Total Nilai</th>
                <th className="px-4 py-3 text-center font-semibold">Status BKU</th>
                <th className="px-4 py-3 text-center font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  </td>
                </tr>
              ) : (
                data.rows.map((r) => (
                  <tr key={r.no_bukti} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 align-top">
                      <div className="font-mono font-semibold text-slate-900">{r.no_bukti}</div>
                      <div className="text-[11px] text-slate-500">{formatTanggal(r.tgl_bukti)}</div>
                    </td>
                    <td className="px-4 py-3 align-top max-w-[220px]">
                      <div className="font-medium text-slate-900 line-clamp-1">{r.nm_skpd || r.kd_skpd}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-1">{r.rekanan || "-"}</div>
                    </td>
                    <td className="px-4 py-3 align-top max-w-[300px]">
                      <div className="text-slate-700 line-clamp-2">{r.ket || "-"}</div>
                    </td>
                    <td className="px-4 py-3 align-top text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatRupiah(r.total)}
                    </td>
                    <td className="px-4 py-3 align-top text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          Number(r.kd_bku) === 1
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {Number(r.kd_bku) === 1 ? "Terverifikasi" : "Menunggu"}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openDetail(r)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> Rincian
                        </button>
                        {canVerify && (
                          <button
                            onClick={() => toggleVerify(r)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                              Number(r.kd_bku) === 1
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {Number(r.kd_bku) === 1 ? "Batal" : "Verifikasi"}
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

      {/* Detail Rincian Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-emerald-300 font-semibold">Rincian Belanja Modal</div>
                <div className="font-bold text-sm">{detailTarget.no_bukti}</div>
              </div>
              <div className="flex items-center gap-2">
                {capability.canWriteKib && detailItems.length > 0 && (
                  <button
                    onClick={async () => {
                      if (!confirm(`Kirim rincian bukti ${detailTarget.no_bukti} langsung ke Pencatatan KIB?`)) return;
                      const res = await fetch("/api/pengadaan", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "kirim_kib",
                          no_bukti: detailTarget.no_bukti,
                          kd_upb: user.kd_upb,
                        }),
                      });
                      const j = await res.json();
                      alert(j.message || j.error || "Selesai");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
                  >
                    Simpan ke KIB
                  </button>
                )}
                <button onClick={() => setDetailTarget(null)} className="p-1.5 rounded-lg hover:bg-slate-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5 overflow-y-auto">
              {detailLoading ? (
                <div className="py-10 text-center">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                </div>
              ) : detailItems.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Tidak ada rincian barang pada bukti ini.
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase">
                    <tr>
                      <th className="px-3 py-2 text-left">Kode & Nama Barang</th>
                      <th className="px-3 py-2 text-left">Rekening</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Harga</th>
                      <th className="px-3 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailItems.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-900">{it.nm_barang}</div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {it.kd_barang} {it.merk ? `• ${it.merk}` : ""}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-slate-600">{it.nm_rek5 || it.kd_rek5}</td>
                        <td className="px-3 py-2 text-right">
                          {it.jumlah} {it.satuan}
                        </td>
                        <td className="px-3 py-2 text-right">{formatRupiah(it.nilai)}</td>
                        <td className="px-3 py-2 text-right font-bold">{formatRupiah(it.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Input Pengadaan Belanja Modal</div>
              <button onClick={() => setCreateOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Nomor Bukti *</label>
                  <input
                    required
                    value={form.no_bukti}
                    onChange={(e) => setForm({ ...form, no_bukti: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tanggal Bukti</label>
                  <input
                    type="date"
                    value={form.tgl_bukti}
                    onChange={(e) => setForm({ ...form, tgl_bukti: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Rekanan / Penyedia</label>
                  <input
                    value={form.rekanan}
                    onChange={(e) => setForm({ ...form, rekanan: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Nomor SP2D</label>
                  <input
                    value={form.no_sp2d}
                    onChange={(e) => setForm({ ...form, no_sp2d: e.target.value })}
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
                  <label className="block font-semibold mb-1">Harga Satuan (Rp)</label>
                  <input
                    type="number"
                    value={form.nilai}
                    onChange={(e) => setForm({ ...form, nilai: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Keterangan / Uraian</label>
                  <textarea
                    rows={2}
                    value={form.ket}
                    onChange={(e) => setForm({ ...form, ket: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold"
                >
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
    </div>
  );
}
