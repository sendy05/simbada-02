"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  MapPin,
  QrCode,
  RotateCcw,
  ScanLine,
  XCircle,
} from "lucide-react";
import {
  KIB_META,
  type DemoAsset,
  type KondisiAset,
} from "@/data/tapsel-demo-assets";
import { formatRupiahShort } from "@/lib/format";
import { RippleButton, SpotlightCard } from "./AngkolaMotifs";

export function OpnameLapanganMode({
  assets,
  initialAsset,
  onCompleteOpname,
  isDark,
}: {
  assets: DemoAsset[];
  initialAsset: DemoAsset | null;
  onCompleteOpname: (asset: DemoAsset, kondisiBaru: KondisiAset, catatan: string) => void;
  isDark: boolean;
}) {
  const [scanned, setScanned] = useState<DemoAsset | null>(initialAsset);
  const [kondisi, setKondisi] = useState<KondisiAset>(initialAsset?.kondisi || "Baik");
  const [catatan, setCatatan] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const simulateScan = (asset: DemoAsset) => {
    setScanned(asset);
    setKondisi(asset.kondisi);
    setCatatan("");
    setPhotoPreview(null);
    setConfirmed(false);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoPreview(url);
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanned) return;
    setConfirmed(true);
    onCompleteOpname(scanned, kondisi, catatan);
  };

  return (
    <div className="max-w-lg mx-auto space-y-4 pb-8">
      <div className="text-center space-y-1">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-400/30 text-[11px] font-bold">
          <QrCode className="w-3.5 h-3.5" /> Mode Opname Lapangan — Ramah Satu Tangan
        </span>
        <h2 className="font-display text-lg font-extrabold">
          Inventarisasi Fisik BMD Tapanuli Selatan
        </h2>
        <p className="text-xs opacity-70">
          Scan QR label aset, ceklis kondisi fisik, lampirkan foto lokasi & simpan berita acara instan.
        </p>
      </div>

      {/* Step 1: QR Scanner Frame */}
      {!scanned && (
        <SpotlightCard isDark={isDark} className="p-5 space-y-4">
          <div className="relative mx-auto w-56 h-48 rounded-2xl border-2 border-amber-400/60 bg-black/70 overflow-hidden flex flex-col items-center justify-center text-white">
            <div className="absolute inset-x-3 top-3 h-0.5 bg-emerald-400 shadow-[0_0_12px_#10b981] animate-qr-scan" />
            <ScanLine className="w-10 h-10 text-amber-300 opacity-85 mb-2" />
            <span className="text-[11px] font-semibold opacity-80">Arahkan kamera ke Label QR BMD</span>
            <span className="text-[10px] text-amber-300/80 mt-1">Atau pilih simulasi scan cepat di bawah</span>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-65">
              Simulasi Scan QR Cepat (Demo)
            </div>
            {assets.slice(0, 4).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => simulateScan(a)}
                className={`w-full min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                  isDark
                    ? "bg-white/[0.04] border-white/10 hover:border-amber-400/50"
                    : "bg-slate-50 border-slate-200 hover:border-rose-400"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{a.nama}</div>
                  <div className="text-[11px] font-mono opacity-65">
                    {a.kodeBarang} • Kec. {a.kecamatan}
                  </div>
                </div>
                <QrCode className="w-4 h-4 text-amber-400 shrink-0" />
              </button>
            ))}
          </div>
        </SpotlightCard>
      )}

      {/* Step 2: Verification Checklist + Photo + Animated Checkmark */}
      {scanned && (
        <SpotlightCard isDark={isDark} className="p-5">
          <AnimatePresence mode="wait">
            {confirmed ? (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-6 text-center space-y-4"
              >
                {/* Drawn SVG Checkmark Animation */}
                <svg viewBox="0 0 80 80" className="w-20 h-20 mx-auto">
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="rgba(16,185,129,0.14)"
                    stroke="#10B981"
                    strokeWidth="3.5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  />
                  <motion.path
                    d="M24 41 L35 52 L57 28"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.4, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>

                <div>
                  <h3 className="font-display text-lg font-extrabold text-emerald-400">
                    Opname Lapangan Terverifikasi!
                  </h3>
                  <p className="text-xs opacity-75 mt-1">
                    <strong>{scanned.nama}</strong> dicatat dalam kondisi{" "}
                    <strong className="text-amber-300">{kondisi}</strong> dan peta langsung diperbarui.
                  </p>
                </div>

                <RippleButton
                  onClick={() => {
                    setScanned(null);
                    setConfirmed(false);
                  }}
                  className="w-full rounded-xl bg-gradient-to-r from-[#8B1E2D] to-[#A82436] text-white text-xs font-bold"
                >
                  <QrCode className="w-4 h-4" /> Scan Aset Berikutnya
                </RippleButton>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleConfirm}
                className="space-y-4"
              >
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      {KIB_META[scanned.kib].kode} • {scanned.kodeBarang}
                    </span>
                    <h3 className="font-display text-sm font-bold mt-1.5">{scanned.nama}</h3>
                    <div className="text-[11px] opacity-70 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-400" />
                      Kec. {scanned.kecamatan} ({scanned.lat.toFixed(4)}, {scanned.lng.toFixed(4)}) •{" "}
                      {formatRupiahShort(scanned.nilaiPerolehan)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScanned(null)}
                    aria-label="Scan ulang"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-white/15 flex items-center justify-center opacity-75 hover:opacity-100"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {/* Large Thumb-Friendly Condition Selector (min 44px+) */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold">1. Ceklis Kondisi Fisik Lapangan</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { val: "Baik", icon: CheckCircle2, color: "emerald" },
                        { val: "Rusak Ringan", icon: AlertTriangle, color: "amber" },
                        { val: "Rusak Berat", icon: XCircle, color: "rose" },
                      ] as const
                    ).map((opt) => {
                      const active = kondisi === opt.val;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setKondisi(opt.val)}
                          className={`min-h-[60px] p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
                            active
                              ? opt.color === "emerald"
                                ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                                : opt.color === "amber"
                                ? "bg-amber-500/20 border-amber-400 text-amber-300"
                                : "bg-rose-500/20 border-rose-400 text-rose-300"
                              : isDark
                              ? "bg-white/[0.03] border-white/10 opacity-75"
                              : "bg-slate-50 border-slate-200 opacity-80"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{opt.val}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Camera Capture */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold">2. Ambil Foto Geotag Lapangan</label>
                  <label
                    className={`min-h-[52px] px-4 py-3 rounded-xl border border-dashed flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer transition ${
                      isDark
                        ? "border-amber-400/40 bg-amber-500/5 hover:bg-amber-500/10 text-amber-200"
                        : "border-rose-400/50 bg-rose-50 hover:bg-rose-100 text-rose-900"
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    <span>{photoPreview ? "Ganti Foto Lapangan" : "Buka Kamera / Pilih Foto"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                  {photoPreview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoPreview}
                      alt="Pratinjau foto opname lapangan"
                      className="w-full h-36 object-cover rounded-xl border border-amber-400/30"
                    />
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold">3. Catatan Petugas Lapangan</label>
                  <textarea
                    rows={2}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="cth: Nomor polisi terbaca jelas, stiker label terpasang..."
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-amber-400/40 ${
                      isDark
                        ? "bg-black/30 border-white/15 text-white"
                        : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <RippleButton
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white text-xs font-bold shadow-lg"
                >
                  <CheckCircle2 className="w-4 h-4" /> Konfirmasi Hasil Opname Lapangan
                </RippleButton>
              </motion.form>
            )}
          </AnimatePresence>
        </SpotlightCard>
      )}
    </div>
  );
}
