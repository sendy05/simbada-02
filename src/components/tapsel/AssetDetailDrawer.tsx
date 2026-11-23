"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileText,
  GitBranch,
  History,
  Lock,
  MapPin,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { KIB_META, type DemoAsset } from "@/data/tapsel-demo-assets";
import { formatRupiah } from "@/lib/format";

export function AssetDetailDrawer({
  asset,
  allAssets,
  onClose,
  onSelectAsset,
  onStartOpname,
  canViewSensitiveDocs,
  isDark,
}: {
  asset: DemoAsset | null;
  allAssets: DemoAsset[];
  onClose: () => void;
  onSelectAsset: (a: DemoAsset) => void;
  onStartOpname: (a: DemoAsset) => void;
  canViewSensitiveDocs: boolean;
  isDark: boolean;
}) {
  const parentAsset = asset?.parentId
    ? allAssets.find((a) => a.id === asset.parentId) ?? null
    : null;
  const childAssets = asset
    ? allAssets.filter((a) => a.parentId === asset.id)
    : [];

  return (
    <AnimatePresence>
      {asset && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[500] bg-black/50 backdrop-blur-xs lg:bg-black/25"
          />
          <motion.aside
            role="dialog"
            aria-label={`Detail Aset ${asset.nama}`}
            initial={{ x: "100%", opacity: 0.4 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className={`fixed top-0 right-0 bottom-0 z-[510] w-full max-w-md border-l shadow-2xl flex flex-col overflow-hidden ${
              isDark
                ? "bg-[#12151d]/96 border-amber-200/15 text-slate-100"
                : "bg-white/96 border-slate-200 text-slate-900"
            } backdrop-blur-xl`}
          >
            {/* Header Photo Visual Banner */}
            <div className={`relative p-5 bg-gradient-to-br ${asset.fotoTone} text-white`}>
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="px-2.5 py-1 rounded-lg bg-black/35 border border-white/20 text-[11px] font-bold tracking-wide">
                  {KIB_META[asset.kib].kode} • {KIB_META[asset.kib].nama}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup panel detail"
                  className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl bg-black/30 hover:bg-black/50 flex items-center justify-center transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1">
                <div className="font-mono text-[11px] text-amber-300 font-semibold">
                  {asset.kodeBarang} • #{asset.id}
                </div>
                <h2 className="font-display text-lg font-bold leading-snug">{asset.nama}</h2>
                <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-amber-300" /> Kec. {asset.kecamatan}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-amber-300" /> {asset.opd}
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px] text-white/75">
                <span>Foto Lapangan: {asset.fotoLabel}</span>
                <span>Thn {asset.tahunPerolehan}</span>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* Kondisi & Administrasi Pills (Icon + Text WCAG AA) */}
              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold border ${
                    asset.kondisi === "Baik"
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : asset.kondisi === "Rusak Ringan"
                      ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      : "bg-rose-500/15 text-rose-400 border-rose-500/30"
                  }`}
                >
                  {asset.kondisi === "Baik" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : asset.kondisi === "Rusak Ringan" ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  Kondisi: {asset.kondisi}
                </span>

                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-semibold bg-amber-500/10 text-amber-400 border border-amber-400/25">
                  Siklus: {asset.siklus}
                </span>

                {asset.sertifikatStatus !== "Tidak Relevan" && (
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-semibold border ${
                      asset.sertifikatStatus === "Bersertifikat"
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                        : "bg-rose-500/10 text-rose-400 border-rose-500/25"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {asset.sertifikatStatus}
                  </span>
                )}
              </div>

              {/* Financial Valuation Card */}
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                }`}
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider opacity-60">
                      Nilai Perolehan
                    </div>
                    <div className="font-display text-sm font-bold mt-0.5">
                      {formatRupiah(asset.nilaiPerolehan)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider opacity-60">
                      Nilai Buku Saat Ini
                    </div>
                    <div className="font-display text-sm font-bold text-emerald-400 mt-0.5">
                      {formatRupiah(asset.nilaiBuku)}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] opacity-75 mb-1">
                    <span>Akumulasi Penyusutan</span>
                    <span className="font-semibold">
                      {formatRupiah(asset.akumulasiPenyusutan)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-700/40 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D4A24C] to-[#A82436]"
                      style={{
                        width: `${
                          asset.nilaiPerolehan > 0
                            ? Math.min(100, Math.round((asset.akumulasiPenyusutan / asset.nilaiPerolehan) * 100))
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
                <p className="text-[11px] opacity-75 leading-relaxed">{asset.spesifikasi}</p>
              </div>

              {/* Parent-Child Connected Assets */}
              {(parentAsset || childAssets.length > 0) && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5" /> Relasi Aset Induk & Turunan
                  </div>
                  {parentAsset && (
                    <button
                      type="button"
                      onClick={() => onSelectAsset(parentAsset)}
                      className={`w-full text-left p-3 rounded-xl border transition min-h-[44px] ${
                        isDark
                          ? "bg-amber-500/10 border-amber-400/30 hover:bg-amber-500/20"
                          : "bg-amber-50 border-amber-200 hover:bg-amber-100"
                      }`}
                    >
                      <div className="text-[10px] uppercase text-amber-400 font-bold">
                        Aset Induk ({KIB_META[parentAsset.kib].kode})
                      </div>
                      <div className="font-semibold mt-0.5">{parentAsset.nama}</div>
                    </button>
                  )}
                  {childAssets.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectAsset(c)}
                      className={`w-full text-left p-3 rounded-xl border transition min-h-[44px] ${
                        isDark
                          ? "bg-white/[0.04] border-white/10 hover:border-amber-400/40"
                          : "bg-slate-50 border-slate-200 hover:border-rose-400"
                      }`}
                    >
                      <div className="text-[10px] uppercase text-emerald-400 font-bold">
                        Aset Turunan di Dalamnya ({KIB_META[c.kib].kode})
                      </div>
                      <div className="font-semibold mt-0.5">{c.nama}</div>
                    </button>
                  ))}
                </div>
              )}

              {/* Riwayat Mutasi & Audit */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-70 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" /> Riwayat Mutasi & Penatausahaan
                </div>
                <div className="space-y-2 border-l-2 border-amber-500/30 pl-3.5 ml-1.5">
                  {asset.riwayatMutasi.map((m, idx) => (
                    <div key={idx} className="relative">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 absolute -left-[20px] top-1" />
                      <div className="font-semibold">{m.aksi}</div>
                      <div className="text-[11px] opacity-70">
                        {m.dari} → {m.ke}
                      </div>
                      <div className="text-[10px] opacity-55 mt-0.5">
                        {m.tanggal} • {m.petugas}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dokumen Administrasi with Role-Based Access Control */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-70 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> Dokumen Pendukung
                </div>
                {asset.dokumen.map((d, i) => {
                  const locked = d.sensitif && !canViewSensitiveDocs;
                  return (
                    <div
                      key={i}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div>
                        <div className="font-semibold">{d.nama}</div>
                        <div className="text-[11px] font-mono opacity-65 mt-0.5">
                          {locked ? "•••••••••• (Dilindungi Hak Akses Peran)" : `${d.nomor} • ${d.tanggal}`}
                        </div>
                      </div>
                      {locked && <Lock className="w-4 h-4 text-amber-400 shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Sticky Action */}
            <div
              className={`p-4 border-t flex gap-2 ${
                isDark ? "border-white/10 bg-[#0f1115]" : "border-slate-200 bg-slate-50"
              }`}
            >
              <button
                type="button"
                onClick={() => onStartOpname(asset)}
                className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#8B1E2D] to-[#A82436] hover:brightness-110 text-white text-xs font-bold shadow"
              >
                Opname Lapangan Aset Ini
              </button>
              <button
                type="button"
                onClick={onClose}
                className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold ${
                  isDark ? "border-white/15 hover:bg-white/5" : "border-slate-300 hover:bg-slate-100"
                }`}
              >
                Tutup
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
