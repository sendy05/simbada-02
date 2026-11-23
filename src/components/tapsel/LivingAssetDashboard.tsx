"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Command,
  Compass,
  Download,
  FileText,
  Filter,
  Landmark,
  Layers,
  MapPin,
  Moon,
  Pause,
  Play,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  Sun,
  Table2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import {
  DEMO_ASSETS,
  EXECUTIVE_SUMMARY_DEMO,
  KECAMATAN_TAPSEL,
  KIB_META,
  type DemoAsset,
  type KibCategory,
  type KondisiAset,
  type SiklusBmdStage,
} from "@/data/tapsel-demo-assets";
import { formatNumber, formatRupiah, formatRupiahShort } from "@/lib/format";
import {
  BagasGodangLoader,
  CountUpMetric,
  RippleButton,
  SpotlightCard,
  UlosEasterEggOverlay,
} from "./AngkolaMotifs";
import { AssetDetailDrawer } from "./AssetDetailDrawer";
import { CommandPalette } from "./CommandPalette";
import {
  KibDonutChart,
  KondisiBarChart,
  PenyusutanLineChart,
  SiklusBmdStepper,
} from "./LivingCharts";
import { OpnameLapanganMode } from "./OpnameLapanganMode";

const TapselLivingMap = dynamic(
  () => import("./TapselLivingMap").then((m) => m.TapselLivingMap),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[450px] lg:min-h-[540px] rounded-2xl border border-amber-200/15 bg-[#12151d] flex items-center justify-center">
        <BagasGodangLoader isDark label="Memuat Kanvas Peta Wilayah Tapanuli Selatan..." />
      </div>
    ),
  }
);

type ViewMode = "peta" | "timeline" | "daftar" | "opname";
type AlertFilterKey =
  | null
  | "belum_sertifikat"
  | "rusak_berat"
  | "data_tidak_lengkap"
  | "belum_inventarisasi";

export function LivingAssetDashboard({
  initialMode = "peta",
}: {
  initialMode?: ViewMode;
}) {
  const { user, capability } = useAppContext();
  const reduced = useReducedMotion();

  const [booting, setBooting] = useState(!reduced);
  const [isDark, setIsDark] = useState(true);
  const [lowDataMode, setLowDataMode] = useState(false);
  const [mode, setMode] = useState<ViewMode>(initialMode);

  const [assets, setAssets] = useState<DemoAsset[]>(DEMO_ASSETS);
  const [selectedAsset, setSelectedAsset] = useState<DemoAsset | null>(null);
  const [opnameTarget, setOpnameTarget] = useState<DemoAsset | null>(null);

  // Interactive Filters
  const [activeKib, setActiveKib] = useState<KibCategory | null>(null);
  const [activeKondisi, setActiveKondisi] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<SiklusBmdStage | null>(null);
  const [focusKecamatan, setFocusKecamatan] = useState<string | null>(null);
  const [alertFilter, setAlertFilter] = useState<AlertFilterKey>(null);

  // Timeline Aset State (2018 - 2026)
  const [timelineYear, setTimelineYear] = useState(2026);
  const [timelinePlaying, setTimelinePlaying] = useState(false);

  // Overlays & Micro-interactions
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [logoClicks, setLogoClicks] = useState(0);
  const [easterEggOpen, setEasterEggOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3400);
  };

  // Brief Bagas Godang opening shimmer
  useEffect(() => {
    if (reduced) {
      setBooting(false);
      return;
    }
    const timer = setTimeout(() => setBooting(false), 520);
    return () => clearTimeout(timer);
  }, [reduced]);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Timeline Auto-Play Animation
  useEffect(() => {
    if (!timelinePlaying) return;
    const iv = setInterval(() => {
      setTimelineYear((yr) => {
        if (yr >= 2026) {
          setTimelinePlaying(false);
          return 2026;
        }
        return yr + 1;
      });
    }, 950);
    return () => clearInterval(iv);
  }, [timelinePlaying]);

  // Filtered assets for Map & Table
  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      if (a.tahunPerolehan > timelineYear) return false;
      if (activeKib && a.kib !== activeKib) return false;
      if (activeKondisi && a.kondisi !== activeKondisi) return false;
      if (activeStage && a.siklus !== activeStage) return false;
      if (focusKecamatan && a.kecamatan !== focusKecamatan) return false;
      if (alertFilter === "belum_sertifikat" && a.sertifikatStatus !== "Belum Bersertifikat") return false;
      if (alertFilter === "rusak_berat" && a.kondisi !== "Rusak Berat") return false;
      if (alertFilter === "data_tidak_lengkap" && a.dataLengkap) return false;
      if (alertFilter === "belum_inventarisasi" && a.inventarisasiStatus !== "Belum") return false;
      return true;
    });
  }, [assets, timelineYear, activeKib, activeKondisi, activeStage, focusKecamatan, alertFilter]);

  const hasActiveFilter = Boolean(
    activeKib || activeKondisi || activeStage || focusKecamatan || alertFilter || timelineYear < 2026
  );

  const resetAllFilters = () => {
    setActiveKib(null);
    setActiveKondisi(null);
    setActiveStage(null);
    setFocusKecamatan(null);
    setAlertFilter(null);
    setTimelineYear(2026);
    setTimelinePlaying(false);
  };

  // Logo 5-click Easter Egg handler
  const handleLogoClick = () => {
    const next = logoClicks + 1;
    if (next >= 5) {
      setLogoClicks(0);
      setEasterEggOpen(true);
    } else {
      setLogoClicks(next);
      if (next >= 3) {
        showToast(`Sentuh ${5 - next}x lagi untuk membuka motif Ulos Angkola...`);
      }
    }
  };

  // Smart Alert click -> filter map immediately!
  const handleSmartAlertClick = (
    key: NonNullable<AlertFilterKey>,
    title: string
  ) => {
    resetAllFilters();
    setAlertFilter(key);
    setMode("peta");
    setNotifOpen(false);
    showToast(`Peta difilter: ${title}`);
  };

  // Complete Opname Lapangan -> updates asset live in demo state!
  const handleCompleteOpname = (
    asset: DemoAsset,
    kondisiBaru: KondisiAset,
    catatan: string
  ) => {
    setAssets((prev) =>
      prev.map((a) =>
        a.id === asset.id
          ? {
              ...a,
              kondisi: kondisiBaru,
              inventarisasiStatus: "Sudah",
              riwayatMutasi: [
                {
                  tanggal: "Baru saja",
                  aksi: `Opname Lapangan (${kondisiBaru})${catatan ? `: ${catatan}` : ""}`,
                  dari: `Kec. ${a.kecamatan}`,
                  ke: "Terverifikasi QR Lapangan",
                  petugas: user.nm_pengguna,
                },
                ...a.riwayatMutasi,
              ],
            }
          : a
      )
    );
    showToast(`Opname ${asset.nama} tersimpan (${kondisiBaru})`);
  };

  // Export CSV (Excel-compatible)
  const handleExportExcel = () => {
    const headers = [
      "ID",
      "Kode Barang",
      "Nama Aset",
      "KIB",
      "OPD",
      "Kecamatan",
      "Tahun",
      "Kondisi",
      "Nilai Perolehan",
      "Nilai Buku",
      "Sertifikat",
      "Siklus BMD",
    ];
    const csvRows = filteredAssets.map((a) =>
      [
        a.id,
        a.kodeBarang,
        a.nama,
        `KIB ${a.kib}`,
        a.opd,
        a.kecamatan,
        a.tahunPerolehan,
        a.kondisi,
        a.nilaiPerolehan,
        a.nilaiBuku,
        a.sertifikatStatus,
        a.siklus,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[headers.join(","), ...csvRows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `peta-aset-tapsel-demo-${timelineYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Laporan Excel (CSV) berhasil diunduh");
  };

  const canViewSensitiveDocs = !capability.isReadOnly;

  const timelineTotalNilai = useMemo(
    () => filteredAssets.reduce((s, a) => s + a.nilaiPerolehan, 0),
    [filteredAssets]
  );

  if (booting) {
    return (
      <div className="min-h-[75vh] rounded-3xl ulos-texture-dark border border-amber-300/15 flex items-center justify-center p-8">
        <BagasGodangLoader isDark label="Menenun Peta Aset Hidup Bumi Tapanuli Selatan..." />
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl border transition-colors duration-500 p-4 sm:p-6 space-y-5 print-area ${
        isDark
          ? "ulos-texture-dark border-amber-200/15 text-slate-100"
          : "ulos-texture-light border-rose-950/15 text-slate-900"
      }`}
    >
      {/* Top Living Canvas Control Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3.5">
          {/* Official Pemkab Tapsel Logo strictly as clean [LOGO] placeholder — 5 clicks triggers Easter Egg */}
          <button
            type="button"
            onClick={handleLogoClick}
            title="Logo Pemkab Tapanuli Selatan (Placeholder)"
            className={`min-h-[48px] min-w-[48px] px-2.5 rounded-2xl border-2 font-display text-[11px] font-extrabold tracking-widest flex flex-col items-center justify-center transition hover:scale-105 active:scale-95 ${
              isDark
                ? "bg-gradient-to-br from-[#8B1E2D] to-[#4A0E17] border-amber-400/50 text-amber-200 shadow-lg shadow-rose-950/50"
                : "bg-gradient-to-br from-[#8B1E2D] to-[#6B1521] border-amber-500 text-amber-100 shadow-md"
            }`}
          >
            <span>[LOGO]</span>
            <span className="text-[8px] font-normal opacity-80">TAPSEL</span>
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight">
                Peta Aset Hidup Bumi Tapsel
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-400 border border-amber-400/30">
                Demo Data • TA {user.tahun}
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Barang Milik Daerah Pemerintah Kabupaten Tapanuli Selatan • Peran Aktif:{" "}
              <strong className={isDark ? "text-amber-300" : "text-rose-900"}>{user.nm_grup}</strong>
            </p>
          </div>
        </div>

        {/* Utility Actions: Command Palette, Smart Alerts, Theme, Hemat Data, Export */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition ${
              isDark
                ? "bg-white/[0.04] border-white/15 text-slate-200 hover:border-amber-400/50"
                : "bg-white border-slate-200 text-slate-700 hover:border-rose-400"
            }`}
          >
            <Command className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Cari Aset / OPD</span>
            <kbd className="px-1.5 py-0.5 rounded bg-black/20 text-[10px] font-mono">Ctrl+K</kbd>
          </button>

          {/* Smart Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifikasi Pintar BMD"
              className={`relative min-h-[44px] min-w-[44px] px-3 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-bold transition ${
                isDark
                  ? "bg-white/[0.04] border-white/15 hover:border-amber-400/50"
                  : "bg-white border-slate-200 hover:border-rose-400"
              }`}
            >
              <Bell className="w-4 h-4 text-amber-400" />
              <span className="w-5 h-5 rounded-full bg-[#8B1E2D] text-white text-[10px] font-extrabold inline-flex items-center justify-center animate-pulse">
                {EXECUTIVE_SUMMARY_DEMO.smartAlerts.length}
              </span>
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className={`absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border shadow-2xl p-3 space-y-2 z-[520] ${
                    isDark
                      ? "bg-[#151821] border-amber-300/25 text-slate-100"
                      : "bg-white border-slate-200 text-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between px-1 pb-1.5 border-b border-white/10">
                    <span className="text-xs font-bold">Peringatan Pintar BMD</span>
                    <span className="text-[10px] opacity-65">Klik untuk filter peta</span>
                  </div>
                  {EXECUTIVE_SUMMARY_DEMO.smartAlerts.map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => handleSmartAlertClick(al.filterKey, al.title)}
                      className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition ${
                        isDark
                          ? "bg-white/[0.03] border-white/10 hover:border-amber-400/50"
                          : "bg-slate-50 border-slate-200 hover:border-rose-400"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            al.severity === "danger"
                              ? "bg-rose-500"
                              : al.severity === "warning"
                              ? "bg-amber-400"
                              : "bg-sky-400"
                          }`}
                        />
                        <span className="text-xs font-bold">{al.title}</span>
                      </div>
                      <p className="text-[11px] opacity-70 mt-1 pl-4">{al.subtitle}</p>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Hemat Data Toggle */}
          <button
            type="button"
            onClick={() => {
              setLowDataMode((v) => !v);
              showToast(!lowDataMode ? "Mode Hemat Data aktif (peta vektor ringan)" : "Peta interaktif penuh aktif");
            }}
            className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
              lowDataMode
                ? "bg-amber-500/20 border-amber-400 text-amber-300"
                : isDark
                ? "bg-white/[0.04] border-white/15 text-slate-300"
                : "bg-white border-slate-200 text-slate-700"
            }`}
            title="Hemat kuota & optimasi jaringan lambat"
          >
            {lowDataMode ? <WifiOff className="w-4 h-4" /> : <Wifi className="w-4 h-4 text-emerald-400" />}
            <span className="hidden md:inline">{lowDataMode ? "Hemat Data" : "HD Map"}</span>
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={() => setIsDark((v) => !v)}
            aria-label="Ubah tema gelap atau terang"
            className={`min-h-[44px] min-w-[44px] rounded-xl border inline-flex items-center justify-center transition ${
              isDark
                ? "bg-white/[0.04] border-white/15 text-amber-300 hover:bg-white/10"
                : "bg-white border-slate-200 text-rose-900 hover:bg-rose-50"
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Export PDF & Excel */}
          <RippleButton
            onClick={handleExportExcel}
            className={`px-3.5 rounded-xl border text-xs font-bold ${
              isDark
                ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/25"
                : "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Excel</span>
          </RippleButton>

          <RippleButton
            onClick={() => window.print()}
            className="px-3.5 rounded-xl bg-gradient-to-r from-[#8B1E2D] to-[#A82436] hover:brightness-110 text-white text-xs font-bold border border-amber-400/30 shadow"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </RippleButton>
        </div>
      </div>

      {/* Mode Switcher Tabs (Beranda Peta, Timeline Aset, Daftar & Analitik, Opname Lapangan) */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div
          className={`inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl border ${
            isDark ? "bg-black/35 border-white/10" : "bg-white/80 border-slate-200"
          }`}
        >
          {(
            [
              { id: "peta", label: "Beranda Peta Hidup", icon: Compass },
              { id: "timeline", label: "Timeline Aset", icon: Clock },
              { id: "daftar", label: "Daftar & Analitik", icon: Table2 },
              { id: "opname", label: "Opname Lapangan (HP)", icon: QrCode },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = mode === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setMode(t.id)}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition ${
                  active
                    ? "bg-gradient-to-r from-[#8B1E2D] to-[#A82436] text-white shadow-md border border-amber-400/35"
                    : isDark
                    ? "text-slate-300 hover:bg-white/5"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Filter Pill Reset */}
        {hasActiveFilter && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="min-h-[44px] px-3.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Filter className="w-3.5 h-3.5" />
            Filter Aktif ({filteredAssets.length} aset) • Reset
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* ABOVE-THE-FOLD 3-SECOND EXECUTIVE KPI STRIP (Pimpinan understands health in < 3s!) */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <SpotlightCard isDark={isDark} className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Total Nilai Aset BMD
            </span>
            <Landmark className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl">
            <CountUpMetric
              value={EXECUTIVE_SUMMARY_DEMO.totalNilaiAset}
              mode="rupiah"
              compact
              trend={EXECUTIVE_SUMMARY_DEMO.trenNilaiPersen}
            />
          </div>
          <div className="text-[11px] opacity-65 mt-1 font-mono">
            {formatRupiah(EXECUTIVE_SUMMARY_DEMO.totalNilaiAset)}
          </div>
        </SpotlightCard>

        <SpotlightCard isDark={isDark} className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Jumlah Unit Tercatat
            </span>
            <Layers className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl">
            <CountUpMetric
              value={EXECUTIVE_SUMMARY_DEMO.totalUnit}
              mode="number"
              trend={EXECUTIVE_SUMMARY_DEMO.trenUnitPersen}
            />
          </div>
          <div className="text-[11px] opacity-65 mt-1">
            82,6% Baik • 15 Kecamatan • KIB A–F
          </div>
        </SpotlightCard>

        <SpotlightCard isDark={isDark} className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Penyusutan TA Berjalan
            </span>
            <Activity className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-xl sm:text-2xl">
            <CountUpMetric
              value={EXECUTIVE_SUMMARY_DEMO.penyusutanTahunBerjalan}
              mode="rupiah"
              compact
              trend={EXECUTIVE_SUMMARY_DEMO.trenPenyusutanPersen}
            />
          </div>
          <div className="text-[11px] opacity-65 mt-1">
            Nilai Buku Total: {formatRupiahShort(EXECUTIVE_SUMMARY_DEMO.nilaiBukuTotal)}
          </div>
        </SpotlightCard>

        <SpotlightCard isDark={isDark} className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Status Administrasi
            </span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-emerald-400">97,0%</span>
            <span className="text-xs opacity-75">Tanah Bersertifikat</span>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2 text-[10px]">
            <button
              type="button"
              onClick={() => handleSmartAlertClick("belum_sertifikat", "37 bidang tanah belum bersertifikat")}
              className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30 font-bold hover:bg-amber-500/25"
            >
              37 Belum Sertifikat
            </button>
            <button
              type="button"
              onClick={() => handleSmartAlertClick("rusak_berat", "12 aset rusak berat menunggu usulan penghapusan")}
              className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-400/30 font-bold hover:bg-rose-500/25"
            >
              12 Usul Hapus
            </button>
          </div>
        </SpotlightCard>
      </motion.div>

      {/* MODE: OPNAME LAPANGAN (MOBILE ONE-HANDED UX) */}
      {mode === "opname" ? (
        <OpnameLapanganMode
          assets={assets}
          initialAsset={opnameTarget}
          onCompleteOpname={handleCompleteOpname}
          isDark={isDark}
        />
      ) : (
        <>
          {/* MODE TIMELINE SLIDER BAR (when in timeline mode) */}
          {mode === "timeline" && (
            <SpotlightCard isDark={isDark} className="p-4 no-print">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <RippleButton
                    onClick={() => {
                      if (!timelinePlaying && timelineYear === 2026) setTimelineYear(2018);
                      setTimelinePlaying((p) => !p);
                    }}
                    className="px-4 rounded-xl bg-gradient-to-r from-[#8B1E2D] to-[#A82436] text-white text-xs font-bold"
                  >
                    {timelinePlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {timelinePlaying ? "Jeda" : "Putar Pertumbuhan"}
                  </RippleButton>
                  <div>
                    <div className="font-display text-sm font-bold text-amber-400">
                      Timeline Pertumbuhan Aset s.d. Tahun {timelineYear}
                    </div>
                    <div className="text-[11px] opacity-70">
                      {filteredAssets.length} titik aset demo • Nilai kumulatif{" "}
                      <strong>{formatRupiahShort(timelineTotalNilai)}</strong>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-1 max-w-md">
                  <span className="text-xs font-mono opacity-65">2018</span>
                  <input
                    type="range"
                    min={2018}
                    max={2026}
                    step={1}
                    value={timelineYear}
                    onChange={(e) => {
                      setTimelinePlaying(false);
                      setTimelineYear(Number(e.target.value));
                    }}
                    aria-label="Slider Tahun Timeline Aset"
                    className="flex-1 accent-amber-400 cursor-pointer h-2"
                  />
                  <span className="text-xs font-mono font-bold text-amber-400">2026</span>
                </div>
              </div>
            </SpotlightCard>
          )}

          {/* MAIN CANVAS: LIVING MAP + INTERACTIVE SIDE INTELLIGENCE */}
          {(mode === "peta" || mode === "timeline") && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-8 flex flex-col">
                <TapselLivingMap
                  assets={filteredAssets}
                  allAssets={assets}
                  selectedAsset={selectedAsset}
                  onSelectAsset={(a) => setSelectedAsset(a)}
                  focusKecamatan={focusKecamatan}
                  onSelectKecamatan={(k) => {
                    setFocusKecamatan(k);
                    if (!k) setSelectedAsset(null);
                  }}
                  isDark={isDark}
                  lowDataMode={lowDataMode}
                  timelineYear={timelineYear}
                />
              </div>

              {/* Right Intelligence Panel: Kecamatan Drilldown + Smart Alerts + Live Feed */}
              <div className="lg:col-span-4 flex flex-col gap-4">
                <SpotlightCard isDark={isDark} className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> Sebaran Kecamatan Tapsel
                    </h3>
                    <span className="text-[11px] opacity-65">{filteredAssets.length} titik</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                    {KECAMATAN_TAPSEL.map((k) => {
                      const cnt = assets.filter((a) => a.kecamatan === k.nama).length;
                      const active = focusKecamatan === k.nama;
                      return (
                        <button
                          key={k.nama}
                          type="button"
                          onClick={() => setFocusKecamatan(active ? null : k.nama)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                            active
                              ? "bg-[#8B1E2D] border-amber-400 text-white"
                              : isDark
                              ? "bg-white/[0.03] border-white/10 text-slate-300 hover:border-amber-400/40"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-rose-400"
                          }`}
                        >
                          {k.nama} {cnt > 0 ? `(${cnt})` : ""}
                        </button>
                      );
                    })}
                  </div>
                </SpotlightCard>

                {/* Recent Activity Feed */}
                <SpotlightCard isDark={isDark} className="p-4 flex-1 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider opacity-80 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Aktivitas Terbaru BMD
                    </h3>
                    <Link
                      href="/verifikasi-spm"
                      className="text-[11px] font-bold text-amber-400 hover:underline"
                    >
                      SPM →
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {EXECUTIVE_SUMMARY_DEMO.aktivitasTerbaru.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => {
                          const target = assets.find((a) => a.id === act.assetId);
                          if (target) setSelectedAsset(target);
                        }}
                        className={`w-full min-h-[48px] p-2.5 rounded-xl border text-left transition ${
                          isDark
                            ? "bg-white/[0.03] border-white/10 hover:border-amber-400/40"
                            : "bg-slate-50 border-slate-200 hover:border-rose-400"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold">
                            {act.tipe}
                          </span>
                          <span className="opacity-60">{act.waktu}</span>
                        </div>
                        <div className="text-xs font-semibold mt-1 line-clamp-1">{act.judul}</div>
                        <div className="text-[10px] opacity-65 mt-0.5">
                          {act.opd} • Kec. {act.kecamatan}
                        </div>
                      </button>
                    ))}
                  </div>
                </SpotlightCard>
              </div>
            </div>
          )}

          {/* 9-STAGE SIKLUS BMD HORIZONTAL STEPPER */}
          <SiklusBmdStepper
            isDark={isDark}
            activeStage={activeStage}
            onSelectStage={setActiveStage}
          />

          {/* 3 LIVING DATA VISUALIZATION CHARTS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <KibDonutChart
              isDark={isDark}
              activeKib={activeKib}
              onSelectKib={setActiveKib}
            />
            <KondisiBarChart
              isDark={isDark}
              activeKondisi={activeKondisi}
              onSelectKondisi={setActiveKondisi}
            />
            <PenyusutanLineChart isDark={isDark} />
          </div>

          {/* DAFTAR ASET INTERAKTIF & INTEGRASI MODUL SIMBADA POSTGRESQL */}
          <SpotlightCard isDark={isDark} className="overflow-hidden">
            <div
              className={`px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3 ${
                isDark ? "border-white/10" : "border-slate-200"
              }`}
            >
              <div>
                <h3 className="font-display text-sm font-bold">
                  Daftar Aset Terpantau ({filteredAssets.length} Aset Demo)
                </h3>
                <p className="text-[11px] opacity-65">
                  Klik baris untuk membuka panel detail & sorot relasi di peta, atau buka modul KIB PostgreSQL penuh
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 no-print">
                {(["a", "b", "c", "d", "e", "f"] as const).map((k) => (
                  <Link
                    key={k}
                    href={`/kib/${k}`}
                    className={`min-h-[36px] px-3 rounded-lg text-[11px] font-bold inline-flex items-center border transition ${
                      isDark
                        ? "bg-white/[0.04] border-white/15 hover:border-amber-400 text-amber-200"
                        : "bg-slate-50 border-slate-200 hover:border-rose-400 text-rose-900"
                    }`}
                  >
                    Data KIB {k.toUpperCase()} →
                  </Link>
                ))}
              </div>
            </div>

            {filteredAssets.length === 0 ? (
              <BagasGodangLoader
                compact
                isDark={isDark}
                label="Tidak ada aset yang cocok dengan filter aktif — klik Reset Filter"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead
                    className={`text-[10px] uppercase tracking-wider border-b ${
                      isDark
                        ? "bg-black/25 text-slate-400 border-white/10"
                        : "bg-slate-50 text-slate-500 border-slate-200"
                    }`}
                  >
                    <tr>
                      <th className="px-4 py-3 text-left">Kode 108 & Nama Aset</th>
                      <th className="px-3 py-3 text-left">OPD & Kecamatan</th>
                      <th className="px-3 py-3 text-center">KIB / Siklus</th>
                      <th className="px-3 py-3 text-center">Kondisi</th>
                      <th className="px-3 py-3 text-center">Administrasi</th>
                      <th className="px-4 py-3 text-right">Nilai Perolehan / Buku</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? "divide-white/5" : "divide-slate-100"}`}>
                    {filteredAssets.map((a) => (
                      <tr
                        key={a.id}
                        onClick={() => setSelectedAsset(a)}
                        className={`cursor-pointer transition ${
                          isDark ? "hover:bg-amber-500/10" : "hover:bg-rose-50/60"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold">{a.nama}</div>
                          <div className="text-[11px] font-mono opacity-65">
                            {a.kodeBarang} • Thn {a.tahunPerolehan}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-medium">{a.opd}</div>
                          <div className="text-[11px] opacity-65">Kec. {a.kecamatan}</div>
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold text-[10px]">
                            KIB {a.kib}
                          </span>
                          <div className="text-[10px] opacity-65 mt-0.5">{a.siklus}</div>
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              a.kondisi === "Baik"
                                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                : a.kondisi === "Rusak Ringan"
                                ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                                : "bg-rose-500/15 text-rose-400 border-rose-500/30"
                            }`}
                          >
                            {a.kondisi === "Baik" ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            {a.kondisi}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center text-[11px]">
                          <div>
                            {a.sertifikatStatus === "Tidak Relevan"
                              ? `Opname: ${a.inventarisasiStatus}`
                              : a.sertifikatStatus}
                          </div>
                          {!a.dataLengkap && (
                            <span className="text-[10px] text-amber-400 font-semibold">
                              Data Belum Lengkap
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="font-display font-bold">
                            {formatRupiahShort(a.nilaiPerolehan)}
                          </div>
                          <div className="text-[10px] opacity-65">
                            Buku: {formatRupiahShort(a.nilaiBuku)}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SpotlightCard>
        </>
      )}

      {/* Slide-in Asset Detail Drawer */}
      <AssetDetailDrawer
        asset={selectedAsset}
        allAssets={assets}
        onClose={() => setSelectedAsset(null)}
        onSelectAsset={(a) => setSelectedAsset(a)}
        onStartOpname={(a) => {
          setSelectedAsset(null);
          setOpnameTarget(a);
          setMode("opname");
        }}
        canViewSensitiveDocs={canViewSensitiveDocs}
        isDark={isDark}
      />

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        assets={assets}
        onSelectAsset={(a) => {
          setMode("peta");
          setSelectedAsset(a);
        }}
        onSelectKecamatan={(kec) => {
          setMode("peta");
          setFocusKecamatan(kec);
        }}
        onSwitchMode={(m) => setMode(m)}
        isDark={isDark}
      />

      {/* Ulos Angkola 5-Click Easter Egg */}
      <UlosEasterEggOverlay
        open={easterEggOpen}
        onClose={() => setEasterEggOpen(false)}
      />

      {/* Animated Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-5 right-5 z-[650] px-4 py-3 rounded-2xl bg-[#151821] text-amber-200 border border-amber-400/40 shadow-2xl text-xs font-bold flex items-center gap-2 no-print"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
