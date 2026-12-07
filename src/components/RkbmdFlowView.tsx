"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Loader2, Pencil, Trash2, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { CetakRkbmdDialog } from "@/components/CetakRkbmdDialog";
import { formatTanggal } from "@/lib/format";

interface UnitRow {
  kd_bidang: string;
  kd_unit: string;
  nm_unit: string;
}

interface SubUnitRow {
  kd_bidang: string;
  kd_unit: string;
  kd_sub: string;
  nm_sub_unit: string;
}

interface UpbRow {
  kd_bidang: string;
  kd_unit: string;
  kd_sub: string;
  kd_upb: string;
  nm_upb: string;
}

interface RkbmdRow {
  id: number | string;
  tgl: string | null;
  kd_upb: string;
  kd_barang: string;
  nm_barang: string;
  kd_kegiatan: string;
  nm_kegiatan: string;
  nm_kegiatan_resolved?: string;
  kd_rekening: string;
  nm_rekening: string;
  nm_rekening_resolved?: string;
  merk: string;
  jumlah: number | string;
  harga: number | string;
  satuan: string;
  keterangan: string;
  jumlah_maximum?: string;
  jumlah_optimal?: string;
  status_barang?: string;
  kondisi?: string;
}

const YEARS = ["2027", "2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017"];

function formatRupiahDec(val: number | string | null | undefined): string {
  const n = Number(val || 0);
  if (!Number.isFinite(n)) return "Rp. 0,00";
  const formatted = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
  return `Rp. ${formatted}`;
}

function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (p: number) => void;
}) {
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  const pages: number[] = [];
  const maxBtns = 5;
  let pStart = Math.max(1, page - 2);
  const pEnd = Math.min(totalPages, pStart + maxBtns - 1);
  if (pEnd - pStart + 1 < maxBtns) {
    pStart = Math.max(1, pEnd - maxBtns + 1);
  }
  for (let i = pStart; i <= pEnd; i++) pages.push(i);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 text-xs text-slate-600">
      <div>
        Showing {start} to {end} of {totalItems} entries
      </div>
      <div className="inline-flex items-center border border-slate-200 rounded-md overflow-hidden divide-x divide-slate-200 self-start sm:self-auto">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3 py-1.5 bg-white hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-white cursor-pointer disabled:cursor-not-allowed"
        >
          Previous
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`px-3 py-1.5 font-medium cursor-pointer ${
              p === page
                ? "bg-[#0d6efd] text-white"
                : "bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages || totalItems === 0}
          onClick={() => onPageChange(page + 1)}
          className="px-3 py-1.5 bg-white hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-white cursor-pointer disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function RkbmdFlowView({ jenis = "rkbmd" }: { jenis?: "rkbmd" | "rkpbmd" }) {
  const { user, capability } = useAppContext();
  const isRkpbmd = jenis === "rkpbmd";
  const docTitle = isRkpbmd
    ? "Rencana Kebutuhan Pemeliharaan Barang Milik Daerah"
    : "Rencana Kebutuhan Barang Milik Daerah";
  const docShort = isRkpbmd ? "R.K.P.B.M.D" : "R.K.B.M.D";
  const step3Title = isRkpbmd
    ? "Daftar Kebutuhan Pemeliharaan Barang Milik Daerah"
    : "Daftar Kebutuhan Barang Milik Daerah";

  // Step state: 1 = Unit list, 2 = Sub Unit list, 3 = Daftar Kebutuhan BMD
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [tahun, setTahun] = useState(user.tahun || "2026");

  // Sync if user changes global year in topbar
  useEffect(() => {
    if (user.tahun) setTahun(user.tahun);
  }, [user.tahun]);

  // Step 1: Units
  const [units, setUnits] = useState<UnitRow[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [unitSearch, setUnitSearch] = useState("");
  const [unitPageSize, setUnitPageSize] = useState(10);
  const [unitPage, setUnitPage] = useState(1);
  const [unitSort, setUnitSort] = useState<{ key: "kd_unit" | "nm_unit"; dir: "asc" | "desc" }>({
    key: "kd_unit",
    dir: "asc",
  });
  const [selectedUnit, setSelectedUnit] = useState<UnitRow | null>(null);

  // Step 2: Sub Units
  const [subUnits, setSubUnits] = useState<SubUnitRow[]>([]);
  const [loadingSubUnits, setLoadingSubUnits] = useState(false);
  const [subSearch, setSubSearch] = useState("");
  const [subPageSize, setSubPageSize] = useState(10);
  const [subPage, setSubPage] = useState(1);
  const [subSort, setSubSort] = useState<{ key: "kd_sub" | "nm_sub_unit"; dir: "asc" | "desc" }>({
    key: "kd_sub",
    dir: "asc",
  });
  const [selectedSubUnit, setSelectedSubUnit] = useState<SubUnitRow | null>(null);

  // Step 3: UPBs & RKBMD items
  const [upbs, setUpbs] = useState<UpbRow[]>([]);
  const [loadingUpbs, setLoadingUpbs] = useState(false);
  const [selectedUpb, setSelectedUpb] = useState<UpbRow | null>(null);

  const [rkbmdData, setRkbmdData] = useState<{
    total: number;
    totalNilai: number;
    rows: RkbmdRow[];
  }>({ total: 0, totalNilai: 0, rows: [] });
  const [loadingRkbmd, setLoadingRkbmd] = useState(false);
  const [itemSearch, setItemSearch] = useState("");
  const [itemPageSize, setItemPageSize] = useState(10);
  const [itemPage, setItemPage] = useState(1);
  const [itemSort, setItemSort] = useState<{ key: string; dir: "asc" | "desc" }>({
    key: "id",
    dir: "desc",
  });

  // Dialogs
  const [openCetakDialog, setOpenCetakDialog] = useState(false);
  const [openFormModal, setOpenFormModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    tgl: `${user.tahun || "2026"}-01-15`,
    kd_barang: "",
    nm_barang: "",
    kd_kegiatan: "",
    nm_kegiatan: "",
    kd_rekening: "",
    nm_rekening: "",
    merk: "",
    jumlah: "1",
    satuan: "Unit",
    jumlah_maximum: "1",
    jumlah_optimal: "0",
    status_barang: "Digunakan",
    kondisi: "Baik",
    harga: "0",
    keterangan: "",
  });

  // Load Step 1 Units on mount
  useEffect(() => {
    let active = true;
    setLoadingUnits(true);
    fetch("/api/reference?type=units")
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        setUnits(json.data || []);
        setLoadingUnits(false);
      })
      .catch(() => {
        if (active) setLoadingUnits(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load Step 2 Sub Units when Unit is selected
  useEffect(() => {
    if (!selectedUnit) {
      setSubUnits([]);
      return;
    }
    let active = true;
    setLoadingSubUnits(true);
    fetch(`/api/reference?type=sub_units&kd_unit=${encodeURIComponent(selectedUnit.kd_unit)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        setSubUnits(json.data || []);
        setLoadingSubUnits(false);
      })
      .catch(() => {
        if (active) setLoadingSubUnits(false);
      });
    return () => {
      active = false;
    };
  }, [selectedUnit]);

  // Load UPBs when Sub Unit is selected
  useEffect(() => {
    if (!selectedSubUnit) {
      setUpbs([]);
      setSelectedUpb(null);
      return;
    }
    let active = true;
    setLoadingUpbs(true);
    fetch(`/api/reference?type=upbs&kd_sub=${encodeURIComponent(selectedSubUnit.kd_sub)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows: UpbRow[] = json.data || [];
        setUpbs(rows);
        const preferred = rows.find((u) => u.kd_upb === user.kd_upb) || rows[0] || null;
        setSelectedUpb(preferred);
        setLoadingUpbs(false);
      })
      .catch(() => {
        if (active) setLoadingUpbs(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSubUnit, user.kd_upb]);

  // Load Step 3 RKBMD/RKPBMD rows for selected UPB
  const loadRkbmdRows = useCallback(async () => {
    if (step !== 3 || !selectedUpb) return;
    setLoadingRkbmd(true);
    const sp = new URLSearchParams({
      jenis,
      kd_upb: selectedUpb.kd_upb,
      exact_upb: "1",
      page: String(itemPage),
      limit: String(itemPageSize),
      sort: itemSort.key,
      dir: itemSort.dir,
    });
    if (tahun && tahun !== "semua") sp.set("tahun", tahun);
    if (itemSearch.trim()) sp.set("q", itemSearch.trim());

    try {
      const res = await fetch(`/api/perencanaan?${sp.toString()}`);
      if (res.ok) {
        setRkbmdData(await res.json());
      }
    } finally {
      setLoadingRkbmd(false);
    }
  }, [jenis, step, selectedUpb, tahun, itemPage, itemPageSize, itemSearch, itemSort]);

  useEffect(() => {
    loadRkbmdRows();
  }, [loadRkbmdRows]);

  // Filtered & paginated Step 1 Units
  const filteredUnits = useMemo(() => {
    const q = unitSearch.trim().toLowerCase();
    const list = q
      ? units.filter(
          (u) => u.kd_unit.toLowerCase().includes(q) || u.nm_unit.toLowerCase().includes(q)
        )
      : [...units];
    list.sort((a, b) => {
      const cmp = a[unitSort.key].localeCompare(b[unitSort.key]);
      return unitSort.dir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [units, unitSearch, unitSort]);

  const unitTotalPages = Math.max(1, Math.ceil(filteredUnits.length / unitPageSize));
  const pagedUnits = filteredUnits.slice((unitPage - 1) * unitPageSize, unitPage * unitPageSize);

  // Filtered & paginated Step 2 Sub Units
  const filteredSubUnits = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    const list = q
      ? subUnits.filter(
          (s) => s.kd_sub.toLowerCase().includes(q) || s.nm_sub_unit.toLowerCase().includes(q)
        )
      : [...subUnits];
    list.sort((a, b) => {
      const cmp = a[subSort.key].localeCompare(b[subSort.key]);
      return subSort.dir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [subUnits, subSearch, subSort]);

  const subTotalPages = Math.max(1, Math.ceil(filteredSubUnits.length / subPageSize));
  const pagedSubUnits = filteredSubUnits.slice((subPage - 1) * subPageSize, subPage * subPageSize);

  const itemTotalPages = Math.max(1, Math.ceil(rkbmdData.total / itemPageSize));

  // Handlers
  const handleSelectUnit = (u: UnitRow) => {
    setSelectedUnit(u);
    setSelectedSubUnit(null);
    setSelectedUpb(null);
    setSubSearch("");
    setSubPage(1);
    setStep(2);
  };

  const handleSelectSubUnit = (s: SubUnitRow) => {
    setSelectedSubUnit(s);
    setItemSearch("");
    setItemPage(1);
    setStep(3);
  };

  const openAddModal = () => {
    const activeYear = /^\d{4}$/.test(tahun) ? tahun : user.tahun || "2026";
    setEditingId(null);
    setForm({
      tgl: `${activeYear}-01-15`,
      kd_barang: "",
      nm_barang: "",
      kd_kegiatan: "",
      nm_kegiatan: "",
      kd_rekening: "",
      nm_rekening: "",
      merk: "",
      jumlah: "1",
      satuan: "Unit",
      jumlah_maximum: "1",
      jumlah_optimal: "0",
      status_barang: "Digunakan",
      kondisi: "Baik",
      harga: "0",
      keterangan: "",
    });
    setOpenFormModal(true);
  };

  const openEditModal = (r: RkbmdRow) => {
    setEditingId(Number(r.id));
    setForm({
      tgl: r.tgl ? String(r.tgl).slice(0, 10) : `${tahun || "2026"}-01-15`,
      kd_barang: r.kd_barang || "",
      nm_barang: r.nm_barang || "",
      kd_kegiatan: r.kd_kegiatan || "",
      nm_kegiatan: r.nm_kegiatan || r.nm_kegiatan_resolved || "",
      kd_rekening: r.kd_rekening || "",
      nm_rekening: r.nm_rekening || r.nm_rekening_resolved || "",
      merk: r.merk || "",
      jumlah: String(r.jumlah ?? "1"),
      satuan: r.satuan || "Unit",
      jumlah_maximum: String(r.jumlah_maximum ?? r.jumlah ?? "1"),
      jumlah_optimal: String(r.jumlah_optimal ?? "0"),
      status_barang: r.status_barang || "Digunakan",
      kondisi: r.kondisi || "Baik",
      harga: String(r.harga ?? "0"),
      keterangan: r.keterangan || "",
    });
    setOpenFormModal(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUpb) return;
    setSaving(true);
    const payload = {
      ...form,
      id: editingId,
      jenis,
      kd_upb: selectedUpb.kd_upb,
    };
    const res = await fetch("/api/perencanaan", {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res.ok) {
      setOpenFormModal(false);
      loadRkbmdRows();
    } else {
      const err = await res.json().catch(() => ({}));
      alert(err.error || `Gagal menyimpan data ${jenis.toUpperCase()}`);
    }
  };

  const handleDeleteRow = async (id: number) => {
    if (!confirm(`Hapus usulan ${jenis.toUpperCase()} ini?`)) return;
    const res = await fetch(`/api/perencanaan?jenis=${jenis}&id=${id}`, { method: "DELETE" });
    if (res.ok) loadRkbmdRows();
  };

  const toggleItemSort = (key: string) => {
    setItemPage(1);
    setItemSort((prev) => ({
      key,
      dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc",
    }));
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 sm:p-7">
        {/* ======================== STEP 1: DAFTAR UNIT (GAMBAR 1) ======================== */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="text-right">
              <h1 className="text-xl sm:text-[26px] font-bold text-slate-700 leading-tight">
                {docTitle}
                <br />({docShort})
              </h1>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenCetakDialog(true)}
                className="inline-flex items-center px-4 py-2 rounded-md bg-[#22c55e] hover:bg-[#16a34a] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                Cetak {docShort}
              </button>
            </div>

            {/* DataTable Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span>Show</span>
                <select
                  value={unitPageSize}
                  onChange={(e) => {
                    setUnitPageSize(Number(e.target.value));
                    setUnitPage(1);
                  }}
                  className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-700"
                >
                  {[10, 25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>entries</span>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="rkbmd-unit-search">Search:</label>
                <input
                  id="rkbmd-unit-search"
                  type="text"
                  value={unitSearch}
                  onChange={(e) => {
                    setUnitSearch(e.target.value);
                    setUnitPage(1);
                  }}
                  className="px-2.5 py-1 rounded border border-slate-300 text-xs w-48 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Unit Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="border-r border-slate-200 px-3 py-2.5 text-left font-bold w-14">
                      No.
                    </th>
                    <th
                      onClick={() =>
                        setUnitSort((s) => ({
                          key: "kd_unit",
                          dir: s.key === "kd_unit" && s.dir === "asc" ? "desc" : "asc",
                        }))
                      }
                      className="border-r border-slate-200 px-3 py-2.5 text-left font-bold w-36 cursor-pointer select-none hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Kode Unit
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </span>
                    </th>
                    <th
                      onClick={() =>
                        setUnitSort((s) => ({
                          key: "nm_unit",
                          dir: s.key === "nm_unit" && s.dir === "asc" ? "desc" : "asc",
                        }))
                      }
                      className="border-r border-slate-200 px-3 py-2.5 text-left font-bold cursor-pointer select-none hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Nama Unit
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </span>
                    </th>
                    <th className="px-3 py-2.5 text-center font-bold w-28">Option</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loadingUnits ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto text-blue-600" />
                      </td>
                    </tr>
                  ) : pagedUnits.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        No data available in table
                      </td>
                    </tr>
                  ) : (
                    pagedUnits.map((u, idx) => (
                      <tr key={u.kd_unit} className="hover:bg-slate-50/80 transition-colors">
                        <td className="border-r border-slate-200 px-3 py-2.5 text-slate-600">
                          {(unitPage - 1) * unitPageSize + idx + 1}.
                        </td>
                        <td className="border-r border-slate-200 px-3 py-2.5 font-mono text-slate-700">
                          {u.kd_unit}
                        </td>
                        <td className="border-r border-slate-200 px-3 py-2.5 text-slate-700">
                          {u.nm_unit}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleSelectUnit(u)}
                            className="px-3.5 py-1.5 rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                          >
                            Lanjutkan
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              page={unitPage}
              totalPages={unitTotalPages}
              totalItems={filteredUnits.length}
              pageSize={unitPageSize}
              onPageChange={setUnitPage}
            />
          </div>
        )}

        {/* ======================== STEP 2: DAFTAR SUB UNIT (GAMBAR 2) ======================== */}
        {step === 2 && selectedUnit && (
          <div className="space-y-4">
            <div className="text-right">
              <h1 className="text-xl sm:text-[26px] font-bold text-slate-700 leading-tight">
                {docTitle}
                <br />({docShort})
              </h1>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center px-4 py-1.5 rounded-md bg-[#ff2b55] hover:bg-[#e11d48] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                Kembali
              </button>
            </div>

            {/* Info Rows matching Image 2 */}
            <div className="border-t border-b border-slate-200 divide-y divide-slate-200 text-xs">
              <div className="grid grid-cols-[130px_14px_1fr] py-2.5 text-[#3b6e5c] font-semibold">
                <span>Nama Unit</span>
                <span>:</span>
                <span>
                  {selectedUnit.kd_unit} - {selectedUnit.nm_unit}
                </span>
              </div>
              <div className="grid grid-cols-[130px_14px_1fr] items-center py-2 text-[#3b6e5c] font-semibold">
                <span>Tahun Anggaran</span>
                <span>:</span>
                <div>
                  <select
                    aria-label="Tahun Anggaran"
                    value={tahun}
                    onChange={(e) => setTahun(e.target.value)}
                    className="px-2 py-0.5 rounded border border-transparent hover:border-slate-300 focus:border-blue-500 bg-transparent text-[#3b6e5c] font-semibold focus:outline-none cursor-pointer"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                    <option value="semua">Semua Tahun</option>
                  </select>
                </div>
              </div>
            </div>

            {/* DataTable Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span>Show</span>
                <select
                  value={subPageSize}
                  onChange={(e) => {
                    setSubPageSize(Number(e.target.value));
                    setSubPage(1);
                  }}
                  className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-700"
                >
                  {[10, 25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>entries</span>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="rkbmd-sub-search">Search:</label>
                <input
                  id="rkbmd-sub-search"
                  type="text"
                  value={subSearch}
                  onChange={(e) => {
                    setSubSearch(e.target.value);
                    setSubPage(1);
                  }}
                  className="px-2.5 py-1 rounded border border-slate-300 text-xs w-48 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Sub Unit Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="border-r border-slate-200 px-3 py-2.5 text-left font-bold w-14">
                      No.
                    </th>
                    <th
                      onClick={() =>
                        setSubSort((s) => ({
                          key: "kd_sub",
                          dir: s.key === "kd_sub" && s.dir === "asc" ? "desc" : "asc",
                        }))
                      }
                      className="border-r border-slate-200 px-3 py-2.5 text-left font-bold w-40 cursor-pointer select-none hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Kode Sub Unit
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </span>
                    </th>
                    <th
                      onClick={() =>
                        setSubSort((s) => ({
                          key: "nm_sub_unit",
                          dir: s.key === "nm_sub_unit" && s.dir === "asc" ? "desc" : "asc",
                        }))
                      }
                      className="border-r border-slate-200 px-3 py-2.5 text-left font-bold cursor-pointer select-none hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Nama Sub Unit
                        <ArrowUpDown className="w-3 h-3 text-slate-400" />
                      </span>
                    </th>
                    <th className="px-3 py-2.5 text-center font-bold w-28">Option</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loadingSubUnits ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto text-blue-600" />
                      </td>
                    </tr>
                  ) : pagedSubUnits.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        No data available in table
                      </td>
                    </tr>
                  ) : (
                    pagedSubUnits.map((s, idx) => (
                      <tr key={s.kd_sub} className="hover:bg-slate-50/80 transition-colors">
                        <td className="border-r border-slate-200 px-3 py-2.5 text-slate-600">
                          {(subPage - 1) * subPageSize + idx + 1}.
                        </td>
                        <td className="border-r border-slate-200 px-3 py-2.5 font-mono text-slate-700">
                          {s.kd_sub}
                        </td>
                        <td className="border-r border-slate-200 px-3 py-2.5 text-slate-700">
                          {s.nm_sub_unit}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleSelectSubUnit(s)}
                            className="px-3.5 py-1.5 rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                          >
                            Lanjutkan
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              page={subPage}
              totalPages={subTotalPages}
              totalItems={filteredSubUnits.length}
              pageSize={subPageSize}
              onPageChange={setSubPage}
            />
          </div>
        )}

        {/* ======================== STEP 3: DAFTAR KEBUTUHAN BMD (GAMBAR 3) ======================== */}
        {step === 3 && selectedUnit && selectedSubUnit && (
          <div className="space-y-4">
            <div className="text-center">
              <h1 className="text-xl sm:text-[26px] font-bold text-slate-700 leading-tight">
                {step3Title}
                <br />( {docShort} )
              </h1>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center px-4 py-1.5 rounded-md bg-[#ff2b55] hover:bg-[#e11d48] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                Kembali
              </button>
            </div>

            {/* 4 Info Rows matching Image 3 */}
            <div className="border-t border-b border-slate-200 divide-y divide-slate-200 text-xs">
              <div className="grid grid-cols-[130px_14px_1fr] py-2.5 text-[#3b6e5c] font-semibold">
                <span>Nama Unit</span>
                <span>:</span>
                <span>
                  {selectedUnit.kd_unit} - {selectedUnit.nm_unit}
                </span>
              </div>
              <div className="grid grid-cols-[130px_14px_1fr] py-2.5 text-[#3b6e5c] font-semibold">
                <span>Nama Sub Unit</span>
                <span>:</span>
                <span>
                  {selectedSubUnit.kd_sub} - {selectedSubUnit.nm_sub_unit}
                </span>
              </div>
              <div className="grid grid-cols-[130px_14px_1fr] items-center py-2 text-[#3b6e5c] font-semibold">
                <span>Nama UPB</span>
                <span>:</span>
                <div>
                  {loadingUpbs ? (
                    <span className="text-slate-400">Memuat UPB...</span>
                  ) : upbs.length > 1 ? (
                    <select
                      aria-label="Nama UPB"
                      value={selectedUpb?.kd_upb || ""}
                      onChange={(e) => {
                        const found = upbs.find((u) => u.kd_upb === e.target.value) || null;
                        setSelectedUpb(found);
                        setItemPage(1);
                      }}
                      className="px-2 py-0.5 rounded border border-slate-200 bg-white text-[#3b6e5c] font-semibold focus:outline-none focus:border-blue-500 max-w-full"
                    >
                      {upbs.map((u) => (
                        <option key={u.kd_upb} value={u.kd_upb}>
                          {u.kd_upb} - {u.nm_upb}
                        </option>
                      ))}
                    </select>
                  ) : selectedUpb ? (
                    <span>
                      {selectedUpb.kd_upb} - {selectedUpb.nm_upb}
                    </span>
                  ) : (
                    <span>-</span>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-[130px_14px_1fr] items-center py-2 text-[#3b6e5c] font-semibold">
                <span>Tahun Anggaran</span>
                <span>:</span>
                <div>
                  <select
                    aria-label="Tahun Anggaran"
                    value={tahun}
                    onChange={(e) => {
                      setTahun(e.target.value);
                      setItemPage(1);
                    }}
                    className="px-2 py-0.5 rounded border border-transparent hover:border-slate-300 focus:border-blue-500 bg-transparent text-[#3b6e5c] font-semibold focus:outline-none cursor-pointer"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                    <option value="semua">Semua Tahun</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Action Buttons (+Tambah Data & Cetak) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {capability.canWritePerencanaan && (
                <button
                  type="button"
                  onClick={openAddModal}
                  disabled={!selectedUpb}
                  className="inline-flex items-center px-4 py-2 rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  +Tambah Data
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpenCetakDialog(true)}
                className="inline-flex items-center px-4 py-2 rounded-md bg-[#22c55e] hover:bg-[#16a34a] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                Cetak {docShort}
              </button>
            </div>

            {/* DataTable Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span>Show</span>
                <select
                  value={itemPageSize}
                  onChange={(e) => {
                    setItemPageSize(Number(e.target.value));
                    setItemPage(1);
                  }}
                  className="px-2 py-1 rounded border border-slate-300 bg-white text-slate-700"
                >
                  {[10, 25, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>entries</span>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="rkbmd-item-search">Search:</label>
                <input
                  id="rkbmd-item-search"
                  type="text"
                  value={itemSearch}
                  onChange={(e) => {
                    setItemSearch(e.target.value);
                    setItemPage(1);
                  }}
                  className="px-2.5 py-1 rounded border border-slate-300 text-xs w-48 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            </div>

            {/* 11-Column Table matching Image 3 */}
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-xs border-collapse min-w-[980px]">
                <thead className="bg-slate-50 text-[#3b6e5c] border-b border-slate-200">
                  <tr>
                    <th className="border-r border-slate-200 px-2.5 py-2.5 text-left font-bold w-11">
                      No.
                    </th>
                    <th
                      onClick={() => toggleItemSort("tgl")}
                      className="border-r border-slate-200 px-2.5 py-2.5 text-left font-bold w-28 cursor-pointer hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Tanggal Pencatatan
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                    <th
                      onClick={() => toggleItemSort("kd_barang")}
                      className="border-r border-slate-200 px-2.5 py-2.5 text-left font-bold w-28 cursor-pointer hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Kode Barang
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                    <th
                      onClick={() => toggleItemSort("nm_barang")}
                      className="border-r border-slate-200 px-2.5 py-2.5 text-left font-bold min-w-[140px] cursor-pointer hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Nama Barang
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                    <th
                      onClick={() => toggleItemSort("nm_rekening")}
                      className="border-r border-slate-200 px-2.5 py-2.5 text-left font-bold min-w-[140px] cursor-pointer hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Rekening
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                    <th
                      onClick={() => toggleItemSort("keterangan")}
                      className="border-r border-slate-200 px-2.5 py-2.5 text-left font-bold min-w-[200px] cursor-pointer hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-between w-full gap-1">
                        Keterangan
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                    <th
                      onClick={() => toggleItemSort("jumlah")}
                      className="border-r border-slate-200 px-2.5 py-2.5 text-right font-bold w-20 cursor-pointer hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-end w-full gap-1">
                        Jumlah
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                    <th
                      onClick={() => toggleItemSort("harga")}
                      className="border-r border-slate-200 px-2.5 py-2.5 text-right font-bold w-28 cursor-pointer hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-end w-full gap-1">
                        Harga
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                    <th
                      onClick={() => toggleItemSort("total")}
                      className="border-r border-slate-200 px-2.5 py-2.5 text-right font-bold w-32 cursor-pointer hover:bg-slate-100"
                    >
                      <span className="inline-flex items-center justify-end w-full gap-1">
                        Total
                        <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                      </span>
                    </th>
                    <th className="border-r border-slate-200 px-2.5 py-2.5 text-center font-bold w-16">
                      Edit
                    </th>
                    <th className="px-2.5 py-2.5 text-center font-bold w-16">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {loadingRkbmd ? (
                    <tr>
                      <td colSpan={11} className="py-10 text-center">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto text-blue-600" />
                      </td>
                    </tr>
                  ) : rkbmdData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-4 px-3 text-slate-500 bg-slate-50/40">
                        No data available in table
                      </td>
                    </tr>
                  ) : (
                    rkbmdData.rows.map((r, idx) => {
                      const rowTotal = Number(r.jumlah || 0) * Number(r.harga || 0);
                      const rekeningLabel =
                        r.nm_rekening || r.nm_rekening_resolved || r.kd_rekening || "-";
                      return (
                        <tr key={String(r.id)} className="hover:bg-slate-50/80">
                          <td className="border-r border-slate-200 px-2.5 py-2 text-slate-600 align-top">
                            {(itemPage - 1) * itemPageSize + idx + 1}.
                          </td>
                          <td className="border-r border-slate-200 px-2.5 py-2 whitespace-nowrap align-top">
                            {formatTanggal(r.tgl)}
                          </td>
                          <td className="border-r border-slate-200 px-2.5 py-2 font-mono whitespace-nowrap align-top">
                            {r.kd_barang || "-"}
                          </td>
                          <td className="border-r border-slate-200 px-2.5 py-2 font-medium text-slate-900 align-top">
                            {r.nm_barang}
                          </td>
                          <td className="border-r border-slate-200 px-2.5 py-2 text-slate-700 align-top">
                            <div>{rekeningLabel}</div>
                            {r.kd_rekening && rekeningLabel !== r.kd_rekening && (
                              <div className="text-[10px] font-mono text-slate-400">
                                {r.kd_rekening}
                              </div>
                            )}
                          </td>
                          <td className="border-r border-slate-200 px-2.5 py-2 text-slate-600 align-top">
                            {r.keterangan || "-"}
                          </td>
                          <td className="border-r border-slate-200 px-2.5 py-2 text-right whitespace-nowrap align-top">
                            {r.jumlah} {r.satuan || ""}
                          </td>
                          <td className="border-r border-slate-200 px-2.5 py-2 text-right whitespace-nowrap align-top">
                            {formatRupiahDec(r.harga)}
                          </td>
                          <td className="border-r border-slate-200 px-2.5 py-2 text-right font-semibold whitespace-nowrap align-top">
                            {formatRupiahDec(rowTotal)}
                          </td>
                          <td className="border-r border-slate-200 px-2 py-2 text-center align-top">
                            {capability.canWritePerencanaan ? (
                              <button
                                type="button"
                                onClick={() => openEditModal(r)}
                                title="Edit Usulan"
                                className="inline-flex items-center justify-center p-1.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-center align-top">
                            {capability.canWritePerencanaan ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(Number(r.id))}
                                title="Hapus Usulan"
                                className="inline-flex items-center justify-center p-1.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              page={itemPage}
              totalPages={itemTotalPages}
              totalItems={rkbmdData.total}
              pageSize={itemPageSize}
              onPageChange={setItemPage}
            />

            {/* Grand Total Row matching Image 3 */}
            <div className="pt-4 border-t border-slate-200 flex justify-end items-baseline gap-5">
              <span className="text-lg sm:text-xl font-bold text-slate-700">Jumlah :</span>
              <span className="text-lg sm:text-xl font-bold text-slate-800 font-mono">
                {formatRupiahDec(rkbmdData.totalNilai)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit RKBMD Modal */}
      {openFormModal && selectedUpb && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div>
                <div className="font-bold text-sm">
                  {editingId ? `Edit Usulan ${docShort}` : `Tambah Data Usulan ${docShort}`}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {selectedUpb.kd_upb} - {selectedUpb.nm_upb}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenFormModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveForm} className="p-6 space-y-3 text-xs overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Tanggal Pencatatan *</label>
                  <input
                    type="date"
                    required
                    value={form.tgl}
                    onChange={(e) => setForm({ ...form, tgl: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kode Barang</label>
                  <input
                    value={form.kd_barang}
                    onChange={(e) => setForm({ ...form, kd_barang: e.target.value })}
                    placeholder="cth. 2.06.03.02.002"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama Barang *</label>
                  <input
                    required
                    value={form.nm_barang}
                    onChange={(e) => setForm({ ...form, nm_barang: e.target.value })}
                    placeholder="cth. Lap Top / Meja Rapat"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kode Rekening</label>
                  <input
                    value={form.kd_rekening}
                    onChange={(e) => setForm({ ...form, kd_rekening: e.target.value })}
                    placeholder="cth. 5.2.02.10.01.0003"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Nama Rekening</label>
                  <input
                    value={form.nm_rekening}
                    onChange={(e) => setForm({ ...form, nm_rekening: e.target.value })}
                    placeholder="cth. Belanja Modal Komputer Unit Lainnya"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama Kegiatan</label>
                  <input
                    value={form.nm_kegiatan}
                    onChange={(e) => setForm({ ...form, nm_kegiatan: e.target.value })}
                    placeholder="cth. Penyediaan Peralatan dan Perlengkapan Kantor"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Jumlah Usulan</label>
                  <input
                    type="number"
                    min="0"
                    value={form.jumlah}
                    onChange={(e) => setForm({ ...form, jumlah: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Satuan</label>
                  <input
                    value={form.satuan}
                    onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                    placeholder="Unit / Paket / Buah"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                {isRkpbmd ? (
                  <>
                    <div>
                      <label className="block font-semibold mb-1">Kondisi Barang</label>
                      <select
                        value={form.kondisi}
                        onChange={(e) => setForm({ ...form, kondisi: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="Baik">Baik</option>
                        <option value="Kurang Baik">Kurang Baik</option>
                        <option value="Rusak Berat">Rusak Berat</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Status Barang</label>
                      <input
                        value={form.status_barang}
                        onChange={(e) => setForm({ ...form, status_barang: e.target.value })}
                        placeholder="Digunakan / Operasional"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block font-semibold mb-1">Kebutuhan Maximum</label>
                      <input
                        type="number"
                        min="0"
                        value={form.jumlah_maximum}
                        onChange={(e) => setForm({ ...form, jumlah_maximum: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Jumlah Dapat Dioptimalisasi</label>
                      <input
                        type="number"
                        min="0"
                        value={form.jumlah_optimal}
                        onChange={(e) => setForm({ ...form, jumlah_optimal: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300"
                      />
                    </div>
                  </>
                )}
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Harga Satuan (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.harga}
                    onChange={(e) => setForm({ ...form, harga: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Keterangan</label>
                  <textarea
                    rows={2}
                    value={form.keterangan}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setOpenFormModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#0d6efd] hover:bg-[#0b5ed7] text-white font-bold"
                >
                  {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cetak R.K.B.M.D / R.K.P.B.M.D Dialog pre-filled with current Unit / Sub Unit / UPB / Tahun */}
      <CetakRkbmdDialog
        open={openCetakDialog}
        onClose={() => setOpenCetakDialog(false)}
        mode={jenis}
        defaultTahun={tahun !== "semua" ? tahun : user.tahun || "2026"}
        defaultKdBidang={selectedUpb?.kd_bidang || selectedUnit?.kd_bidang}
        defaultKdUnit={selectedUnit?.kd_unit}
        defaultKdSub={selectedSubUnit?.kd_sub}
        defaultKdUpb={selectedUpb?.kd_upb}
      />
    </div>
  );
}
