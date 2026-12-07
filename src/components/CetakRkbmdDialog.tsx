"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Printer, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";

interface BidangRow {
  kd_bidang: string;
  nm_bidang: string;
}
interface UnitRow {
  kd_bidang: string;
  kd_unit: string;
  nm_unit: string;
}
interface SubUnitRow {
  kd_unit: string;
  kd_sub: string;
  nm_sub_unit: string;
}
interface UpbRow {
  kd_sub: string;
  kd_upb: string;
  nm_upb: string;
}

interface CetakRkbmdDialogProps {
  open: boolean;
  onClose: () => void;
  mode?: "rkbmd" | "rkpbmd";
  defaultTahun?: string;
  defaultKdBidang?: string;
  defaultKdUnit?: string;
  defaultKdSub?: string;
  defaultKdUpb?: string;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function CetakRkbmdDialog({
  open,
  onClose,
  mode = "rkbmd",
  defaultTahun,
  defaultKdBidang,
  defaultKdUnit,
  defaultKdSub,
  defaultKdUpb,
}: CetakRkbmdDialogProps) {
  const { user } = useAppContext();
  const isRkpbmd = mode === "rkpbmd";
  const topBarTitle = isRkpbmd
    ? "Cetak Rencana Kebutuhan Pemeliharaan Barang Milik Daerah (R.K.P.B.M.D) :"
    : "Cetak Rencana Kebutuhan Barang Milik Daerah (R.K.B.M.D) :";
  const headingTitle = isRkpbmd ? "Cetak R.K.P.B.M.D" : "Cetak R.K.B.M.D";

  const [bidangList, setBidangList] = useState<BidangRow[]>([]);
  const [unitList, setUnitList] = useState<UnitRow[]>([]);
  const [subUnitList, setSubUnitList] = useState<SubUnitRow[]>([]);
  const [upbList, setUpbList] = useState<UpbRow[]>([]);
  const [yearList, setYearList] = useState<string[]>([
    "2027",
    "2026",
    "2025",
    "2024",
    "2023",
    "2022",
    "2021",
    "2020",
    "2019",
    "2018",
    "2017",
  ]);

  const [kdBidang, setKdBidang] = useState("");
  const [kdUnit, setKdUnit] = useState("");
  const [kdSub, setKdSub] = useState("");
  const [kdUpb, setKdUpb] = useState("");
  const [tahun, setTahun] = useState("");
  const [tempat, setTempat] = useState("Sipirok");
  const [tanggal, setTanggal] = useState(getTodayIso);
  const [isExcel, setIsExcel] = useState(false);

  const [loadingInit, setLoadingInit] = useState(false);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [loadingUpbs, setLoadingUpbs] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Sync default year & reset error whenever dialog opens
  useEffect(() => {
    if (!open) return;
    setErrorMsg("");
    if (defaultTahun && /^\d{4}$/.test(defaultTahun)) {
      setTahun(defaultTahun);
    } else if (user.tahun && /^\d{4}$/.test(user.tahun)) {
      setTahun(user.tahun);
    } else {
      setTahun("");
    }
  }, [open, defaultTahun, user.tahun]);

  // Initial load: Bidang list & RKBMD/RKPBMD years
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoadingInit(true);
    const yearType = isRkpbmd ? "rkpbmd_years" : "rkbmd_years";

    Promise.all([
      fetch("/api/reference?type=bidang").then((r) => r.json()),
      fetch(`/api/reference?type=${yearType}`).then((r) => r.json()),
    ])
      .then(([bidJson, yrJson]) => {
        if (!active) return;
        const bids: BidangRow[] = bidJson.data || [];
        setBidangList(bids);

        if (Array.isArray(yrJson.data) && yrJson.data.length > 0) {
          setYearList(yrJson.data);
        }

        // Determine smart initial Bidang
        const derivedBid =
          defaultKdBidang ||
          (defaultKdUnit ? defaultKdUnit.split(".")[2] : "") ||
          (defaultKdUpb ? defaultKdUpb.split(".")[2] : "") ||
          ((user.kd_unit || user.kd_upb || "").split(".")[2] || "");

        const preferred =
          bids.find((b) => b.kd_bidang === derivedBid)?.kd_bidang ||
          bids.find((b) => b.kd_bidang === "13")?.kd_bidang ||
          bids[0]?.kd_bidang ||
          "";

        setKdBidang(preferred);
        setLoadingInit(false);
      })
      .catch(() => {
        if (active) setLoadingInit(false);
      });

    return () => {
      active = false;
    };
  }, [open, isRkpbmd, defaultKdBidang, defaultKdUnit, defaultKdUpb, user.kd_unit, user.kd_upb]);

  // Cascade 1: Bidang -> Unit
  useEffect(() => {
    if (!open || !kdBidang) {
      setUnitList([]);
      setKdUnit("");
      return;
    }
    let active = true;
    setLoadingUnits(true);
    fetch(`/api/reference?type=units&kd_bidang=${encodeURIComponent(kdBidang)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows: UnitRow[] = json.data || [];
        setUnitList(rows);
        const preferred =
          rows.find((u) => u.kd_unit === defaultKdUnit)?.kd_unit ||
          rows.find((u) => u.kd_unit === user.kd_unit)?.kd_unit ||
          rows[0]?.kd_unit ||
          "";
        setKdUnit(preferred);
        setLoadingUnits(false);
      })
      .catch(() => {
        if (active) setLoadingUnits(false);
      });
    return () => {
      active = false;
    };
  }, [open, kdBidang, defaultKdUnit, user.kd_unit]);

  // Cascade 2: Unit -> Sub Unit
  useEffect(() => {
    if (!open || !kdUnit) {
      setSubUnitList([]);
      setKdSub("");
      return;
    }
    let active = true;
    setLoadingSubs(true);
    fetch(`/api/reference?type=sub_units&kd_unit=${encodeURIComponent(kdUnit)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows: SubUnitRow[] = json.data || [];
        setSubUnitList(rows);
        const preferred =
          rows.find((s) => s.kd_sub === defaultKdSub)?.kd_sub ||
          rows.find((s) => s.kd_sub === user.kd_sub)?.kd_sub ||
          rows[0]?.kd_sub ||
          "";
        setKdSub(preferred);
        setLoadingSubs(false);
      })
      .catch(() => {
        if (active) setLoadingSubs(false);
      });
    return () => {
      active = false;
    };
  }, [open, kdUnit, defaultKdSub, user.kd_sub]);

  // Cascade 3: Sub Unit -> UPB
  useEffect(() => {
    if (!open || !kdSub) {
      setUpbList([]);
      setKdUpb("");
      return;
    }
    let active = true;
    setLoadingUpbs(true);
    fetch(`/api/reference?type=upbs&kd_sub=${encodeURIComponent(kdSub)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows: UpbRow[] = json.data || [];
        setUpbList(rows);
        const preferred =
          rows.find((u) => u.kd_upb === defaultKdUpb)?.kd_upb ||
          rows.find((u) => u.kd_upb === user.kd_upb)?.kd_upb ||
          rows[0]?.kd_upb ||
          "";
        setKdUpb(preferred);
        setLoadingUpbs(false);
      })
      .catch(() => {
        if (active) setLoadingUpbs(false);
      });
    return () => {
      active = false;
    };
  }, [open, kdSub, defaultKdUpb, user.kd_upb]);

  // Escape key closes modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!tahun) {
      setErrorMsg("Silakan pilih Tahun Laporan terlebih dahulu.");
      return;
    }

    const sp = new URLSearchParams();
    if (kdBidang) sp.set("kd_bidang", kdBidang);
    if (kdUnit) sp.set("kd_unit", kdUnit);
    if (kdSub) sp.set("kd_sub", kdSub);
    if (kdUpb) sp.set("kd_upb", kdUpb);
    sp.set("tahun", tahun);
    sp.set("tempat", tempat.trim() || "Sipirok");
    if (tanggal) sp.set("tanggal", tanggal);

    const apiPath = isRkpbmd ? "/api/perencanaan/cetak-rkpbmd" : "/api/perencanaan/cetak-rkbmd";
    const filePrefix = isRkpbmd ? "RKPBMD" : "RKBMD";
    const printPath = isRkpbmd ? "/cetak/rkpbmd" : "/cetak/rkbmd";

    if (isExcel) {
      const excelUrl = `${apiPath}?${sp.toString()}&format=excel`;
      const link = document.createElement("a");
      link.href = excelUrl;
      link.download = `${filePrefix}_${kdUpb || kdUnit || "ALL"}_${tahun}.xls`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    const printUrl = `${printPath}?${sp.toString()}`;
    const win = window.open(printUrl, "_blank");
    if (!win) {
      window.location.href = printUrl;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cetak-rkbmd-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-login-enter max-h-[92vh] flex flex-col">
        {/* Top Bar matching SIMBADA reference */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-xs sm:text-sm font-semibold text-slate-600">{topBarTitle}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 sm:px-10 py-6">
          <h2
            id="cetak-rkbmd-dialog-title"
            className="text-2xl sm:text-[28px] font-normal text-slate-500 text-center md:text-right md:pr-12 mb-5 tracking-tight"
          >
            {headingTitle}
          </h2>

          {errorMsg && (
            <div className="mb-4 px-4 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {loadingInit ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span>Memuat daftar Bidang, Unit, Sub Unit, dan UPB...</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
              {/* Kode Bidang */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 py-3.5">
                <label
                  htmlFor="rkbmd-kd-bidang"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Kode Bidang
                </label>
                <select
                  id="rkbmd-kd-bidang"
                  name="kd_bidang"
                  value={kdBidang}
                  onChange={(e) => setKdBidang(e.target.value)}
                  disabled={user.level !== "1"}
                  className="w-full max-w-2xl px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:bg-slate-50"
                >
                  {bidangList.length === 0 && <option value="">-- Tidak ada Bidang --</option>}
                  {bidangList.map((b) => (
                    <option key={b.kd_bidang} value={b.kd_bidang}>
                      {b.kd_bidang} - {b.nm_bidang}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kode Unit */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 py-3.5">
                <label
                  htmlFor="rkbmd-kd-unit"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Kode Unit
                </label>
                <div className="relative max-w-2xl">
                  <select
                    id="rkbmd-kd-unit"
                    name="kd_unit"
                    value={kdUnit}
                    onChange={(e) => setKdUnit(e.target.value)}
                    disabled={loadingUnits || user.level !== "1"}
                    className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:bg-slate-50"
                  >
                    {unitList.length === 0 && (
                      <option value="">{loadingUnits ? "Memuat..." : "-- Pilih Unit --"}</option>
                    )}
                    {unitList.map((u) => (
                      <option key={u.kd_unit} value={u.kd_unit}>
                        {u.kd_unit} - {u.nm_unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Kode Sub Unit */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 py-3.5">
                <label
                  htmlFor="rkbmd-kd-sub"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Kode Sub Unit
                </label>
                <div className="relative max-w-2xl">
                  <select
                    id="rkbmd-kd-sub"
                    name="kd_sub"
                    value={kdSub}
                    onChange={(e) => setKdSub(e.target.value)}
                    disabled={loadingSubs || user.level === "3" || user.level === "4"}
                    className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:bg-slate-50"
                  >
                    {subUnitList.length === 0 && (
                      <option value="">{loadingSubs ? "Memuat..." : "-- Pilih Sub Unit --"}</option>
                    )}
                    {subUnitList.map((s) => (
                      <option key={s.kd_sub} value={s.kd_sub}>
                        {s.kd_sub} - {s.nm_sub_unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Kode UPB */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 py-3.5">
                <label
                  htmlFor="rkbmd-kd-upb"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Kode UPB
                </label>
                <div className="relative max-w-2xl">
                  <select
                    id="rkbmd-kd-upb"
                    name="kd_upb"
                    value={kdUpb}
                    onChange={(e) => setKdUpb(e.target.value)}
                    disabled={loadingUpbs || user.level === "4"}
                    className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:bg-slate-50"
                  >
                    {upbList.length === 0 && (
                      <option value="">{loadingUpbs ? "Memuat..." : "-- Pilih UPB --"}</option>
                    )}
                    {upbList.map((u) => (
                      <option key={u.kd_upb} value={u.kd_upb}>
                        {u.kd_upb} - {u.nm_upb}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Tahun Laporan */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 py-3.5">
                <label
                  htmlFor="rkbmd-tahun"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Tahun Laporan
                </label>
                <select
                  id="rkbmd-tahun"
                  name="tahun"
                  value={tahun}
                  onChange={(e) => {
                    setTahun(e.target.value);
                    setErrorMsg("");
                  }}
                  className="w-full max-w-xs px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                >
                  <option value="">Pilih Tahun :</option>
                  {yearList.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tempat Cetak */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 py-3.5">
                <label
                  htmlFor="rkbmd-tempat"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Tempat Cetak
                </label>
                <input
                  id="rkbmd-tempat"
                  name="tempat"
                  type="text"
                  value={tempat}
                  onChange={(e) => setTempat(e.target.value)}
                  placeholder="Sipirok"
                  className="w-full max-w-xl px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>

              {/* Tanggal Cetak */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 py-3.5">
                <label
                  htmlFor="rkbmd-tanggal"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Tanggal Cetak
                </label>
                <input
                  id="rkbmd-tanggal"
                  name="tanggal"
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full max-w-xs px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>

              {/* Excel Checkbox */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 py-3.5">
                <div className="hidden md:block" />
                <label
                  htmlFor="rkbmd-excel"
                  className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none w-fit"
                >
                  <input
                    id="rkbmd-excel"
                    name="excel"
                    type="checkbox"
                    checked={isExcel}
                    onChange={(e) => setIsExcel(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-400 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Excel</span>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 md:gap-6 pt-4">
                <div className="hidden md:block" />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] active:bg-[#0a58ca] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#ff2b55] hover:bg-[#e11d48] active:bg-[#be123c] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                  >
                    Kembali
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
