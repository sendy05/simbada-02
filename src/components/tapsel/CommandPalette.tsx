"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Compass,
  FileSpreadsheet,
  Landmark,
  MapPin,
  QrCode,
  Search,
  Settings,
  X,
} from "lucide-react";
import {
  KECAMATAN_TAPSEL,
  KIB_META,
  type DemoAsset,
} from "@/data/tapsel-demo-assets";
import { formatRupiahShort } from "@/lib/format";

export function CommandPalette({
  open,
  onClose,
  assets,
  onSelectAsset,
  onSelectKecamatan,
  onSwitchMode,
  isDark,
}: {
  open: boolean;
  onClose: () => void;
  assets: DemoAsset[];
  onSelectAsset: (a: DemoAsset) => void;
  onSelectKecamatan: (kec: string) => void;
  onSwitchMode: (mode: "peta" | "daftar" | "timeline" | "opname") => void;
  isDark: boolean;
}) {
  const router = useRouter();
  const [queryText, setQueryText] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setQueryText("");
      setActiveIdx(0);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list: {
      id: string;
      group: string;
      title: string;
      subtitle: string;
      icon: "asset" | "kec" | "nav" | "opname" | "laporan" | "setting";
      action: () => void;
    }[] = [];

    const navActions = [
      { id: "nav-peta", title: "Beranda Peta Aset Hidup", subtitle: "Kanvas interaktif wilayah Tapanuli Selatan", icon: "nav" as const, action: () => onSwitchMode("peta") },
      { id: "nav-daftar", title: "Daftar Aset & Analitik", subtitle: "Grafik KIB, kondisi, penyusutan & tabel aset", icon: "asset" as const, action: () => onSwitchMode("daftar") },
      { id: "nav-opname", title: "Mode Opname Lapangan (Scan QR)", subtitle: "Tampilan mobile petugas inventarisasi satu tangan", icon: "opname" as const, action: () => onSwitchMode("opname") },
      { id: "nav-laporan", title: "Pusat Laporan Resmi BMD", subtitle: "KIB, BI, KIR, Rekon Neraca, E-BMD (PDF/CSV)", icon: "laporan" as const, action: () => router.push("/laporan") },
      { id: "nav-setting", title: "Pengaturan & Role Grup Menu", subtitle: "Kelola 11 role pengguna & otorisasi menu", icon: "setting" as const, action: () => router.push("/utilitas/grup-menu") },
    ];

    navActions
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.subtitle.toLowerCase().includes(q))
      .forEach((n) => list.push({ ...n, group: "Navigasi Cepat" }));

    assets
      .filter(
        (a) =>
          !q ||
          a.nama.toLowerCase().includes(q) ||
          a.kodeBarang.toLowerCase().includes(q) ||
          a.opd.toLowerCase().includes(q) ||
          a.kecamatan.toLowerCase().includes(q)
      )
      .slice(0, 6)
      .forEach((a) =>
        list.push({
          id: a.id,
          group: "Aset BMD (Kode / Nama / OPD)",
          title: a.nama,
          subtitle: `${a.kodeBarang} • ${KIB_META[a.kib].kode} • ${a.opd} • ${formatRupiahShort(a.nilaiPerolehan)}`,
          icon: "asset",
          action: () => onSelectAsset(a),
        })
      );

    KECAMATAN_TAPSEL.filter((k) => !q || k.nama.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((k) =>
        list.push({
          id: `kec-${k.nama}`,
          group: "Kecamatan Tapanuli Selatan",
          title: `Kecamatan ${k.nama}`,
          subtitle: "Terbang kamera peta langsung ke wilayah kecamatan",
          icon: "kec",
          action: () => onSelectKecamatan(k.nama),
        })
      );

    return list;
  }, [queryText, assets, onSelectAsset, onSelectKecamatan, onSwitchMode, router]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(results.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && results[activeIdx]) {
        e.preventDefault();
        results[activeIdx].action();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, activeIdx, onClose]);

  const renderIcon = (kind: string) => {
    switch (kind) {
      case "kec":
        return <MapPin className="w-4 h-4 text-amber-400" />;
      case "nav":
        return <Compass className="w-4 h-4 text-emerald-400" />;
      case "opname":
        return <QrCode className="w-4 h-4 text-rose-400" />;
      case "laporan":
        return <FileSpreadsheet className="w-4 h-4 text-sky-400" />;
      case "setting":
        return <Settings className="w-4 h-4 text-slate-400" />;
      default:
        return <Landmark className="w-4 h-4 text-amber-300" />;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[600] bg-black/65 backdrop-blur-xs flex items-start justify-center pt-[12vh] p-4"
        >
          <motion.div
            role="dialog"
            aria-label="Command Palette Pencarian Aset"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${
              isDark
                ? "bg-[#141720] border-amber-300/25 text-slate-100"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div
              className={`flex items-center gap-3 px-4 py-3.5 border-b ${
                isDark ? "border-white/10" : "border-slate-200"
              }`}
            >
              <Search className="w-4 h-4 text-amber-400 shrink-0" />
              <input
                autoFocus
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setActiveIdx(0);
                }}
                placeholder="Cari kode barang 108, nama aset, OPD, atau kecamatan..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg opacity-65 hover:opacity-100"
                aria-label="Tutup pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
              {results.length === 0 ? (
                <div className="py-10 text-center text-xs opacity-60">
                  Tidak ditemukan aset, OPD, atau kecamatan untuk &ldquo;{queryText}&rdquo;.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl flex items-center gap-3 text-left transition ${
                      idx === activeIdx
                        ? "bg-[#8B1E2D] text-white"
                        : isDark
                        ? "hover:bg-white/5"
                        : "hover:bg-slate-100"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center shrink-0">
                      {renderIcon(item.icon)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{item.title}</div>
                      <div className="text-[11px] opacity-75 truncate">{item.subtitle}</div>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider opacity-60 hidden sm:inline shrink-0">
                      {item.group.split(" ")[0]}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div
              className={`px-4 py-2.5 border-t text-[11px] flex items-center justify-between opacity-65 ${
                isDark ? "border-white/10 bg-black/20" : "border-slate-100 bg-slate-50"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" /> Gunakan ↑ ↓ lalu Enter untuk memilih
              </span>
              <span>ESC untuk menutup</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
