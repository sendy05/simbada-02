"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Loader2,
  Printer,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { DataPagination } from "@/components/DataPagination";
import { formatNumber, formatRupiah, formatTanggal } from "@/lib/format";

interface SpmRow {
  row_id: string;
  no_spm: string;
  tgl_spm: string;
  kd_skpd: string;
  nm_skpd: string;
  nm_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: string;
  status: string | null;
  ket: string | null;
  tindak_lanjut: string | null;
  user_staff: string | null;
  tgl_updatestaff: string | null;
  user_kasi: string | null;
  tgl_updatekasi: string | null;
}

export default function VerifikasiSpmPage() {
  const searchParams = useSearchParams();
  const { user, capability } = useAppContext();

  const [tahap, setTahap] = useState(searchParams.get("tahap") || (capability.canVerifySpm2 && !capability.canApproveSpm3 ? "2" : "1"));
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [tahun, setTahun] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    total: number;
    totalNilai: number;
    queue: { t1Pending: number; t2Pending: number; t3Done: number; koreksi: number };
    rows: SpmRow[];
  }>({
    total: 0,
    totalNilai: 0,
    queue: { t1Pending: 0, t2Pending: 0, t3Done: 0, koreksi: 0 },
    rows: [],
  });

  const [selected, setSelected] = useState<SpmRow | null>(null);
  const [baRow, setBaRow] = useState<SpmRow | null>(null);
  const [formStatus, setFormStatus] = useState("Sudah Sesuai");
  const [formKet, setFormKet] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({
      tahap,
      page: String(page),
      limit: "25",
    });
    if (statusFilter) sp.set("status", statusFilter);
    if (tahun) sp.set("tahun", tahun);
    if (q) sp.set("q", q);

    const res = await fetch(`/api/verifikasi-spm?${sp.toString()}`);
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
    setLoading(false);
  }, [tahap, statusFilter, tahun, q, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const canActOnTahap =
    (tahap === "1" && capability.canVerifySpm1) ||
    (tahap === "2" && capability.canVerifySpm2) ||
    (tahap === "3" && capability.canApproveSpm3);

  const openModal = (row: SpmRow) => {
    setSelected(row);
    setFormStatus(row.status || "Sudah Sesuai");
    setFormKet(row.ket || "");
  };

  const handleSubmitVerif = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    const res = await fetch("/api/verifikasi-spm", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tahap,
        no_spm: selected.no_spm,
        kd_rek6: selected.kd_rek6,
        status: formStatus,
        ket: formKet,
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (res.ok) {
      setSelected(null);
      setToast(json.message || "Berhasil disimpan");
      setTimeout(() => setToast(""), 3500);
      loadData();
    } else {
      alert(json.error || "Gagal menyimpan verifikasi");
    }
  };

  const statusBadge = (st: string | null) => {
    if (st === "Sudah Sesuai") {
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    }
    if (st === "Termin") {
      return "bg-sky-50 text-sky-700 border-sky-200";
    }
    if (st === "Koreksi") {
      return "bg-rose-50 text-rose-700 border-rose-200";
    }
    return "bg-amber-50 text-amber-700 border-amber-200";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Rekonsiliasi & Verifikasi SPM 3-Tingkat (V01 → V03 → V02)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Sesuai alur live SIMBADA: Tahap 1 Pemeriksaan Staff (V01) → Tahap 2 Pengesahan Kasubid (V03) → Tahap 3 Pengesahan Kabid (V02)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/persediaan/stock-opname"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-emerald-400"
          >
            <ExternalLink className="w-3 h-3" /> Daftar Stock Opname
          </Link>
          <Link
            href="/pengadaan/modal"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-emerald-400"
          >
            <ExternalLink className="w-3 h-3" /> Daftar Pengadaan
          </Link>
          <Link
            href="/laporan?jenis=rekon_neraca"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-emerald-400"
          >
            <ExternalLink className="w-3 h-3" /> Rekap Rekonsiliasi Aset
          </Link>
          {toast && (
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow">
              {toast}
            </div>
          )}
        </div>
      </div>

      {/* 3-Step Pipeline Tabs matching exact live SIMBADA order */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 no-print">
        {[
          {
            id: "1",
            code: "V01",
            title: "Pemeriksaan SPM",
            role: "Staff Bidang Aset",
            count: data.queue.t1Pending,
            desc: "Menunggu pemeriksaan staff",
            allowed: capability.canVerifySpm1,
          },
          {
            id: "2",
            code: "V03",
            title: "Pengesahan Kasubid",
            role: "Kasi / Kasubid Aset",
            count: data.queue.t2Pending,
            desc: "Sudah diperiksa staff, menunggu Kasubid",
            allowed: capability.canVerifySpm2,
          },
          {
            id: "3",
            code: "V02",
            title: "Pengesahan SPM (Kabid)",
            role: "Kabid Aset / Admin Super",
            count: data.queue.t3Done,
            desc: "Disahkan Kasubid / Siap cetak Berita Acara",
            allowed: capability.canApproveSpm3,
          },
        ].map((step) => {
          const active = tahap === step.id;
          return (
            <button
              key={step.id}
              onClick={() => {
                setTahap(step.id);
                setPage(1);
              }}
              className={`text-left p-4 rounded-2xl border transition ${
                active
                  ? "bg-slate-900 text-white border-slate-900 shadow-md"
                  : "bg-white text-slate-800 border-slate-200 hover:border-emerald-400"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                    active ? "bg-emerald-500 text-slate-950" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {step.code} • {step.role}
                </span>
                {step.allowed && (
                  <span className="text-[10px] font-semibold text-emerald-400">
                    ✓ Wewenang Anda
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <div className="text-sm font-bold">{step.title}</div>
                <div className="text-xl font-extrabold">{formatNumber(step.count)}</div>
              </div>
              <div className={`text-[11px] mt-0.5 ${active ? "text-slate-300" : "text-slate-500"}`}>
                {step.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari Nomor SPM, rekening, kegiatan, atau SKPD..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="">Semua Status</option>
          <option value="belum">Belum Diperiksa</option>
          <option value="Sudah Sesuai">Sudah Sesuai</option>
          <option value="Termin">Termin</option>
          <option value="Koreksi">Koreksi</option>
        </select>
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
        <div className="ml-auto text-xs font-semibold text-slate-700">
          Total Nilai: <span className="text-emerald-700">{formatRupiah(data.totalNilai)}</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Nomor & Tgl SPM</th>
                <th className="px-4 py-3 text-left font-semibold">SKPD & Sub Kegiatan</th>
                <th className="px-4 py-3 text-left font-semibold">Rekening Belanja</th>
                <th className="px-4 py-3 text-right font-semibold">Nilai (Rp)</th>
                <th className="px-4 py-3 text-center font-semibold">Status & Jejak Verifikasi</th>
                <th className="px-4 py-3 text-center font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-600" />
                    Memuat data SPM...
                  </td>
                </tr>
              ) : data.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Tidak ada data SPM pada filter ini.
                  </td>
                </tr>
              ) : (
                data.rows.map((r) => (
                  <tr key={r.row_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 align-top">
                      <div className="font-mono font-semibold text-slate-900 max-w-[200px] break-all">
                        {r.no_spm}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {formatTanggal(r.tgl_spm)}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top max-w-[280px]">
                      <div className="font-semibold text-slate-800 line-clamp-1">{r.nm_skpd}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                        {r.nm_sub_kegiatan || r.nm_kegiatan}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top max-w-[220px]">
                      <div className="font-mono text-[11px] text-slate-500">{r.kd_rek6}</div>
                      <div className="text-slate-800 line-clamp-2">{r.nm_rek6}</div>
                    </td>
                    <td className="px-4 py-3 align-top text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatRupiah(r.nilai)}
                    </td>
                    <td className="px-4 py-3 align-top text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge(
                          r.status
                        )}`}
                      >
                        {r.status || "Belum Diperiksa"}
                      </span>
                      <div className="text-[10px] text-slate-500 mt-1 space-y-0.5">
                        {r.user_staff && <div>V01 Staff: {r.user_staff}</div>}
                        {r.user_kasi && <div>V03 Kasubid: {r.user_kasi}</div>}
                        {r.ket && (
                          <div className="italic text-slate-600 line-clamp-1" title={r.ket}>
                            &ldquo;{r.ket}&rdquo;
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-center">
                      <div className="inline-flex items-center gap-1">
                        {canActOnTahap && (
                          <button
                            onClick={() => openModal(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition"
                          >
                            {tahap === "1" ? (
                              <>
                                <ShieldCheck className="w-3.5 h-3.5" /> Periksa
                              </>
                            ) : tahap === "2" ? (
                              <>
                                <ClipboardCheck className="w-3.5 h-3.5" /> Sahkan
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                              </>
                            )}
                          </button>
                        )}
                        <button
                          onClick={() => setBaRow(r)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                          title="Cetak Berita Acara Rekonsiliasi SPM"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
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

      {/* Verification Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-xs text-emerald-300 font-semibold">
                  {tahap === "1"
                    ? "V01 — Pemeriksaan SPM (Staff Bidang Aset)"
                    : tahap === "2"
                    ? "V02 — Pengesahan SPM (Kasi Bidang Aset)"
                    : "V03 — Persetujuan Final SPM (Admin Super)"}
                </div>
                <div className="font-bold text-sm mt-0.5 break-all">{selected.no_spm}</div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitVerif} className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="font-semibold text-slate-900">{selected.nm_skpd}</div>
                <div className="text-slate-600">{selected.nm_rek6}</div>
                <div className="font-bold text-emerald-700 pt-1">
                  Nilai: {formatRupiah(selected.nilai)}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Keputusan Verifikasi
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Sudah Sesuai">Sudah Sesuai</option>
                  <option value="Termin">Termin</option>
                  <option value="Koreksi">Koreksi (Kembalikan ke SKPD)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catatan Pemeriksaan / Koreksi
                </label>
                <textarea
                  rows={3}
                  value={formKet}
                  onChange={(e) => setFormKet(e.target.value)}
                  placeholder="Tuliskan catatan pemeriksaan atau alasan koreksi..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan Verifikasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Print-Ready Berita Acara Rekonsiliasi SPM Modal */}
      {baRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden print-area">
            <div className="px-6 py-3.5 bg-slate-900 text-white flex items-center justify-between no-print">
              <div className="font-bold text-sm">Berita Acara Rekonsiliasi SPM</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak BA
                </button>
                <button onClick={() => setBaRow(null)} className="p-1.5 rounded-lg hover:bg-slate-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-8 text-xs space-y-5 text-slate-900">
              <div className="text-center border-b-2 border-slate-900 pb-3">
                <div className="font-bold uppercase tracking-wider">Pemerintah Kabupaten Tapanuli Selatan</div>
                <div className="text-sm font-extrabold uppercase">Badan Pengelola Keuangan, Pendapatan dan Aset Daerah</div>
                <div className="font-bold underline mt-2">BERITA ACARA REKONSILIASI SPM ASET & PERSEDIAAN</div>
              </div>
              <table className="w-full text-xs">
                <tbody>
                  <tr><td className="py-1 w-40 font-semibold">Nomor SPM</td><td>: {baRow.no_spm}</td></tr>
                  <tr><td className="py-1 font-semibold">Tanggal SPM</td><td>: {formatTanggal(baRow.tgl_spm)}</td></tr>
                  <tr><td className="py-1 font-semibold">SKPD / Unit</td><td>: {baRow.nm_skpd} ({baRow.kd_skpd})</td></tr>
                  <tr><td className="py-1 font-semibold">Rekening Belanja</td><td>: {baRow.kd_rek6} — {baRow.nm_rek6}</td></tr>
                  <tr><td className="py-1 font-semibold">Nilai SPM</td><td className="font-bold">: {formatRupiah(baRow.nilai)}</td></tr>
                  <tr><td className="py-1 font-semibold">Status Verifikasi</td><td className="font-bold">: {baRow.status || "Belum Diperiksa"}</td></tr>
                  {baRow.ket && <tr><td className="py-1 font-semibold">Catatan</td><td>: {baRow.ket}</td></tr>}
                </tbody>
              </table>
              <div className="grid grid-cols-3 gap-4 pt-8 text-center">
                <div>
                  <div className="font-semibold">Diperiksa Oleh (V01)</div>
                  <div className="text-[11px] text-slate-500">Staff Bidang Aset</div>
                  <div className="mt-10 font-bold underline">{baRow.user_staff || "...................."}</div>
                </div>
                <div>
                  <div className="font-semibold">Disetujui Kasubid (V03)</div>
                  <div className="text-[11px] text-slate-500">Kasubid Penatausahaan</div>
                  <div className="mt-10 font-bold underline">{baRow.user_kasi || "...................."}</div>
                </div>
                <div>
                  <div className="font-semibold">Disahkan Kabid (V02)</div>
                  <div className="text-[11px] text-slate-500">Kabid Pengelolaan Aset</div>
                  <div className="mt-10 font-bold underline">....................</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
