"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Eye,
  Loader2,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { DataPagination } from "@/components/DataPagination";
import {
  formatKondisi,
  formatNumber,
  formatRupiah,
  formatStatusAset,
  formatTanggal,
} from "@/lib/format";

const KIB_TABS = [
  { key: "a", code: "KIB A", label: "Tanah" },
  { key: "b", code: "KIB B", label: "Peralatan & Mesin" },
  { key: "c", code: "KIB C", label: "Gedung & Bangunan" },
  { key: "d", code: "KIB D", label: "Jalan, Irigasi & Jaringan" },
  { key: "e", code: "KIB E", label: "Aset Tetap Lainnya" },
  { key: "f", code: "KIB F", label: "KDP" },
  { key: "g", code: "KIB G", label: "Aset Tak Berwujud" },
];

type KibRow = Record<string, string | number | null | undefined>;

export default function KibPage() {
  const params = useParams<{ jenis: string }>();
  const jenis = (params?.jenis || "b").toLowerCase();
  const { user, capability } = useAppContext();

  const [q, setQ] = useState("");
  const [tahun, setTahun] = useState("");
  const [kondisi, setKondisi] = useState("");
  const [status, setStatus] = useState("aktif");
  const [kdUpbFilter, setKdUpbFilter] = useState("");
  const [upbs, setUpbs] = useState<{ kd_upb: string; nm_upb: string }[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    title: string;
    total: number;
    totalNilai: number;
    rows: KibRow[];
  }>({ title: "", total: 0, totalNilai: 0, rows: [] });

  const [detailRow, setDetailRow] = useState<KibRow | null>(null);
  const [labelRow, setLabelRow] = useState<KibRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/reference?type=upbs")
      .then((r) => r.json())
      .then((d) => setUpbs(d.data || []))
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({
      page: String(page),
      limit: "25",
      status,
    });
    if (q) sp.set("q", q);
    if (tahun) sp.set("tahun", tahun);
    if (kondisi) sp.set("kondisi", kondisi);
    if (kdUpbFilter) sp.set("kd_upb", kdUpbFilter);

    const res = await fetch(`/api/kib/${jenis}?${sp.toString()}`);
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
    setLoading(false);
  }, [jenis, page, status, q, tahun, kondisi, kdUpbFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      kd_upb: user.kd_upb || upbs[0]?.kd_upb || "",
      tgl_perolehan: `${user.tahun}-01-01`,
      kd_aset5: "",
      kd_aset108: "",
      nm_barang: "",
      asal_usul: "Pembelian",
      nilai: "0",
      kondisi: "1",
      merk: "",
      type: "",
      nomor_polisi: "",
      pengguna: "",
      luas: "",
      alamat: "",
      lokasi: "",
      no_sertifikat: "",
      judul: "",
      keterangan: "",
    });
    setFormOpen(true);
  };

  const openEdit = (row: KibRow) => {
    setEditingId(Number(row.id));
    setForm({
      kd_upb: String(row.kd_upb || ""),
      tgl_perolehan: row.tgl_perolehan ? String(row.tgl_perolehan).slice(0, 10) : "",
      kd_aset5: String(row.kd_aset5 || ""),
      kd_aset108: String(row.kd_aset108 || ""),
      nm_barang: String(row.nm_barang || ""),
      asal_usul: String(row.asal_usul || "Pembelian"),
      nilai: String(row.nilai || "0"),
      kondisi: String(row.kondisi || "1"),
      merk: String(row.merk || ""),
      type: String(row.type || ""),
      nomor_polisi: String(row.nomor_polisi || ""),
      pengguna: String(row.pengguna || ""),
      luas: String(row.luas || ""),
      alamat: String(row.alamat || ""),
      lokasi: String(row.lokasi || ""),
      no_sertifikat: String(row.no_sertifikat || ""),
      judul: String(row.judul || ""),
      keterangan: String(row.keterangan || ""),
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const method = editingId ? "PUT" : "POST";
    const payload = editingId ? { ...form, id: editingId } : form;
    const res = await fetch(`/api/kib/${jenis}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res.ok) {
      setFormOpen(false);
      loadData();
    } else {
      const err = await res.json();
      alert(err.error || "Gagal menyimpan data KIB");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Hapus data aset ini dari database?")) return;
    const res = await fetch(`/api/kib/${jenis}?id=${id}`, { method: "DELETE" });
    if (res.ok) loadData();
    else {
      const err = await res.json();
      alert(err.error || "Gagal menghapus data");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & KIB Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {data.title || `Penatausahaan KIB ${jenis.toUpperCase()}`}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Total {formatNumber(data.total)} item • Nilai Perolehan{" "}
            <span className="font-bold text-emerald-700">{formatRupiah(data.totalNilai)}</span>
          </p>
        </div>

        {capability.canWriteKib && (
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition self-start"
          >
            <Plus className="w-4 h-4" /> Tambah Aset KIB {jenis.toUpperCase()}
          </button>
        )}
      </div>

      {/* KIB A-G Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {KIB_TABS.map((t) => {
          const active = t.key === jenis;
          return (
            <Link
              key={t.key}
              href={`/kib/${t.key}`}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition ${
                active
                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:border-emerald-400"
              }`}
            >
              {t.code} • {t.label}
            </Link>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama barang, kode 108, merk, nopol, sertifikat..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>

        {user.level !== "4" && (
          <select
            value={kdUpbFilter}
            onChange={(e) => {
              setKdUpbFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white max-w-[240px]"
          >
            <option value="">Semua UPB / SKPD</option>
            {upbs.map((u) => (
              <option key={u.kd_upb} value={u.kd_upb}>
                {u.kd_upb} — {u.nm_upb}
              </option>
            ))}
          </select>
        )}

        <select
          value={tahun}
          onChange={(e) => {
            setTahun(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="">Semua Tahun</option>
          {["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018"].map((y) => (
            <option key={y} value={y}>
              Perolehan {y}
            </option>
          ))}
        </select>

        {jenis !== "a" && (
          <select
            value={kondisi}
            onChange={(e) => {
              setKondisi(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="">Semua Kondisi</option>
            <option value="1">Baik</option>
            <option value="2">Kurang Baik</option>
            <option value="3">Rusak Berat</option>
          </select>
        )}

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="aktif">Aset Aktif</option>
          <option value="mutasi">Mutasi</option>
          <option value="hapus">Dihapuskan</option>
          <option value="usulan_hapus">Usulan Hapus</option>
          <option value="semua">Semua Status</option>
        </select>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Kode & Reg</th>
                <th className="px-4 py-3 text-left font-semibold">Nama Barang & Spesifikasi</th>
                <th className="px-4 py-3 text-left font-semibold">UPB / Lokasi</th>
                <th className="px-4 py-3 text-left font-semibold">Perolehan</th>
                {jenis !== "a" && (
                  <th className="px-4 py-3 text-center font-semibold">Kondisi</th>
                )}
                <th className="px-4 py-3 text-right font-semibold">Nilai (Rp)</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                <th className="px-4 py-3 text-center font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-600" />
                    Memuat data KIB {jenis.toUpperCase()}...
                  </td>
                </tr>
              ) : data.rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Tidak ada data ditemukan.
                  </td>
                </tr>
              ) : (
                data.rows.map((r) => {
                  const kond = formatKondisi(r.kondisi as string);
                  const st = formatStatusAset(r.status as number);
                  return (
                    <tr key={String(r.id)} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-800">
                          {r.kd_aset108 || r.kd_aset5 || "-"}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Reg #{String(r.no_register || 0).padStart(4, "0")}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top max-w-[280px]">
                        <div className="font-semibold text-slate-900 line-clamp-2">
                          {r.nm_barang || "-"}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                          {jenis === "b" &&
                            [r.merk, r.type, r.nomor_polisi, r.pengguna].filter(Boolean).join(" • ")}
                          {jenis === "a" &&
                            [r.luas ? `${r.luas} m²` : "", r.no_sertifikat, r.alamat].filter(Boolean).join(" • ")}
                          {jenis === "c" &&
                            [r.luas ? `${r.luas} m²` : "", r.lokasi].filter(Boolean).join(" • ")}
                          {jenis === "d" &&
                            [r.konstruksi, r.ruas_jalan, r.lokasi].filter(Boolean).join(" • ")}
                          {jenis === "e" &&
                            [r.judul, r.pencipta, r.spesifikasi].filter(Boolean).join(" • ")}
                          {(jenis === "f" || jenis === "g") &&
                            [r.lokasi, r.merk, r.keterangan].filter(Boolean).join(" • ")}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top max-w-[200px]">
                        <div className="text-slate-800 line-clamp-1 font-medium">
                          {r.nm_upb || r.kd_upb}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">{r.kd_upb}</div>
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="text-slate-800">{formatTanggal(r.tgl_perolehan as string)}</div>
                        <div className="text-[11px] text-slate-500">{r.asal_usul || "-"}</div>
                      </td>
                      {jenis !== "a" && (
                        <td className="px-4 py-3 align-top text-center">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${kond.color}`}
                          >
                            {kond.label}
                          </span>
                        </td>
                      )}
                      <td className="px-4 py-3 align-top text-right font-bold text-slate-900 whitespace-nowrap">
                        {formatRupiah(r.nilai as string)}
                      </td>
                      <td className="px-4 py-3 align-top text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${st.color}`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setDetailRow(r)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="Detail Aset"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setLabelRow(r)}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Cetak Label Aset"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                          {capability.canWriteKib && (
                            <>
                              <button
                                onClick={() => openEdit(r)}
                                className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50"
                                title="Edit"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(Number(r.id))}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                                title="Hapus"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <DataPagination page={page} limit={25} total={data.total} onPageChange={setPage} />
      </div>

      {/* Detail Modal */}
      {detailRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-xs text-emerald-300 font-semibold">
                  Detail Aset KIB {jenis.toUpperCase()} • ID #{detailRow.id}
                </div>
                <div className="font-bold text-sm mt-0.5">{detailRow.nm_barang}</div>
              </div>
              <button
                onClick={() => setDetailRow(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {Object.entries(detailRow)
                .filter(([, v]) => v !== null && v !== "" && v !== undefined)
                .map(([k, v]) => (
                  <div key={k} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-semibold uppercase text-slate-400">{k}</div>
                    <div className="font-medium text-slate-900 mt-0.5 break-words">
                      {k === "nilai" || k === "nilai_buku" || k === "nilai_penyusutan"
                        ? formatRupiah(v as string)
                        : String(v)}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">
                {editingId ? `Edit Aset KIB ${jenis.toUpperCase()}` : `Tambah Aset KIB ${jenis.toUpperCase()}`}
              </div>
              <button
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">UPB / SKPD</label>
                  <select
                    required
                    disabled={!!editingId || user.level === "4"}
                    value={form.kd_upb || ""}
                    onChange={(e) => setForm({ ...form, kd_upb: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                  >
                    <option value="">-- Pilih UPB --</option>
                    {upbs.map((u) => (
                      <option key={u.kd_upb} value={u.kd_upb}>
                        {u.kd_upb} — {u.nm_upb}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Nama Barang *</label>
                  <input
                    required
                    value={form.nm_barang || ""}
                    onChange={(e) => setForm({ ...form, nm_barang: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode Barang (Permendagri 17)</label>
                  <input
                    value={form.kd_aset5 || ""}
                    onChange={(e) => setForm({ ...form, kd_aset5: e.target.value })}
                    placeholder="cth: 02.06.01.04.01"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode Barang 108 (Permendagri 108)</label>
                  <input
                    value={form.kd_aset108 || ""}
                    onChange={(e) => setForm({ ...form, kd_aset108: e.target.value })}
                    placeholder="cth: 1.3.2.05.02.01.001"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Perolehan</label>
                  <input
                    type="date"
                    value={form.tgl_perolehan || ""}
                    onChange={(e) => setForm({ ...form, tgl_perolehan: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nilai Perolehan (Rp)</label>
                  <input
                    type="number"
                    required
                    value={form.nilai || "0"}
                    onChange={(e) => setForm({ ...form, nilai: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Asal Usul</label>
                  <select
                    value={form.asal_usul || "Pembelian"}
                    onChange={(e) => setForm({ ...form, asal_usul: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="Pembelian">Pembelian (APBD)</option>
                    <option value="BOS">Dana BOS</option>
                    <option value="Hibah">Hibah</option>
                    <option value="Mutasi">Mutasi</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                {jenis !== "a" && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Kondisi</label>
                    <select
                      value={form.kondisi || "1"}
                      onChange={(e) => setForm({ ...form, kondisi: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="1">Baik</option>
                      <option value="2">Kurang Baik</option>
                      <option value="3">Rusak Berat</option>
                    </select>
                  </div>
                )}

                {jenis === "b" && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Merk / Type</label>
                      <input
                        value={form.merk || ""}
                        onChange={(e) => setForm({ ...form, merk: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nomor Polisi</label>
                      <input
                        value={form.nomor_polisi || ""}
                        onChange={(e) => setForm({ ...form, nomor_polisi: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Pemakai / Pengguna</label>
                      <input
                        value={form.pengguna || ""}
                        onChange={(e) => setForm({ ...form, pengguna: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                  </>
                )}

                {jenis === "a" && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Luas (m²)</label>
                      <input
                        type="number"
                        value={form.luas || ""}
                        onChange={(e) => setForm({ ...form, luas: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">No. Sertifikat</label>
                      <input
                        value={form.no_sertifikat || ""}
                        onChange={(e) => setForm({ ...form, no_sertifikat: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Alamat</label>
                      <input
                        value={form.alamat || ""}
                        onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                  </>
                )}

                {(jenis === "c" || jenis === "d" || jenis === "f") && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Luas (m²)</label>
                      <input
                        value={form.luas || ""}
                        onChange={(e) => setForm({ ...form, luas: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Lokasi</label>
                      <input
                        value={form.lokasi || ""}
                        onChange={(e) => setForm({ ...form, lokasi: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      />
                    </div>
                  </>
                )}

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Keterangan</label>
                  <textarea
                    rows={2}
                    value={form.keterangan || ""}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Print-Ready Label Aset Sticker Modal (mirrors live SIMBADA Label feature) */}
      {labelRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden print-area">
            <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between no-print">
              <div className="font-bold text-xs">Cetak Label Inventaris BMD</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak Label
                </button>
                <button onClick={() => setLabelRow(null)} className="p-1 rounded hover:bg-slate-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="border-2 border-slate-900 rounded-xl p-4 text-xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <div>
                    <div className="font-extrabold uppercase text-[11px]">PEMKAB TAPANULI SELATAN</div>
                    <div className="text-[10px] text-slate-600">KIB {jenis.toUpperCase()} • BARANG MILIK DAERAH</div>
                  </div>
                  <div className="w-10 h-10 rounded border border-slate-900 flex items-center justify-center font-extrabold text-sm">
                    {jenis.toUpperCase()}
                  </div>
                </div>
                <div className="font-mono font-bold text-sm tracking-wide">
                  {labelRow.kd_upb} / {labelRow.kd_aset108 || labelRow.kd_aset5}
                </div>
                <div className="font-bold text-slate-900">{labelRow.nm_barang}</div>
                <div className="flex justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                  <span>Reg: #{String(labelRow.no_register || 0).padStart(5, "0")}</span>
                  <span>Thn: {labelRow.tgl_perolehan ? String(labelRow.tgl_perolehan).slice(0, 4) : "-"}</span>
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                  {labelRow.nm_upb || labelRow.kd_upb}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
