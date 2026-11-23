"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import {
  EXECUTIVE_SUMMARY_DEMO,
  KIB_META,
  type KibCategory,
  type SiklusBmdStage,
} from "@/data/tapsel-demo-assets";
import { formatNumber, formatRupiahShort } from "@/lib/format";
import { SpotlightCard } from "./AngkolaMotifs";

/**
 * 1. Rotating Fill Donut Chart (KIB A–F) with magnetic cursor-following tooltip
 */
export function KibDonutChart({
  isDark,
  activeKib,
  onSelectKib,
}: {
  isDark: boolean;
  activeKib: KibCategory | null;
  onSelectKib: (kib: KibCategory | null) => void;
}) {
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState<{
    kib: KibCategory;
    x: number;
    y: number;
  } | null>(null);

  const items = (Object.keys(KIB_META) as KibCategory[]).map((k) => ({
    key: k,
    ...KIB_META[k],
  }));
  const total = items.reduce((s, it) => s + it.totalNilaiDemo, 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <SpotlightCard isDark={isDark} className="p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-display text-sm font-bold">Komposisi Nilai KIB A–F</h3>
          <p className="text-[11px] opacity-65">Klik segmen untuk memfilter peta</p>
        </div>
        {activeKib && (
          <button
            type="button"
            onClick={() => onSelectKib(null)}
            className="text-[11px] font-bold text-amber-400 hover:underline"
          >
            Reset ({activeKib})
          </button>
        )}
      </div>

      <div className="relative flex flex-col sm:flex-row items-center gap-5">
        <div
          className="relative w-40 h-40 shrink-0"
          onMouseLeave={() => setHovered(null)}
        >
          <motion.svg
            viewBox="0 0 160 160"
            className="w-full h-full -rotate-90"
            initial={reduced ? false : { rotate: -140, opacity: 0.4 }}
            animate={{ rotate: -90, opacity: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.08)"}
              strokeWidth="18"
            />
            {items.map((it, idx) => {
              const frac = it.totalNilaiDemo / total;
              const dash = frac * circumference;
              const offset = -cumulative * circumference;
              cumulative += frac;
              const isSelected = activeKib === it.key;

              return (
                <motion.circle
                  key={it.key}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={it.warna}
                  strokeWidth={isSelected ? 22 : 18}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  className="cursor-pointer transition-all duration-200"
                  style={{
                    opacity: activeKib && !isSelected ? 0.35 : 1,
                  }}
                  initial={reduced ? false : { strokeDasharray: `0 ${circumference}` }}
                  animate={{ strokeDasharray: `${dash} ${circumference}` }}
                  transition={{ duration: 0.7, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => onSelectKib(isSelected ? null : it.key)}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                    if (!rect) return;
                    setHovered({
                      kib: it.key,
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    });
                  }}
                />
              );
            })}
          </motion.svg>

          {/* Center label */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] uppercase tracking-wider opacity-60">
              {activeKib ? `KIB ${activeKib}` : "6 Golongan"}
            </span>
            <span className="font-display text-sm font-extrabold">
              {activeKib
                ? formatRupiahShort(KIB_META[activeKib].totalNilaiDemo)
                : formatRupiahShort(total)}
            </span>
          </div>

          {/* Magnetic Tooltip */}
          {hovered && (
            <div
              className="pointer-events-none absolute z-30 px-2.5 py-1.5 rounded-xl bg-slate-950 text-white border border-amber-400/40 shadow-xl text-[11px] whitespace-nowrap transition-transform duration-75"
              style={{
                left: Math.min(115, Math.max(8, hovered.x + 12)),
                top: Math.max(4, hovered.y - 36),
              }}
            >
              <div className="font-bold text-amber-300">
                {KIB_META[hovered.kib].kode} — {KIB_META[hovered.kib].nama}
              </div>
              <div>
                {formatRupiahShort(KIB_META[hovered.kib].totalNilaiDemo)} •{" "}
                {formatNumber(KIB_META[hovered.kib].totalUnitDemo)} unit
              </div>
            </div>
          )}
        </div>

        {/* Accessible Legend */}
        <div className="flex-1 w-full grid grid-cols-2 gap-2 text-xs">
          {items.map((it) => {
            const active = activeKib === it.key;
            return (
              <button
                key={it.key}
                type="button"
                onClick={() => onSelectKib(active ? null : it.key)}
                className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-left transition flex items-center gap-2 ${
                  active
                    ? "border-amber-400 bg-amber-500/15"
                    : isDark
                    ? "border-white/10 bg-white/[0.03] hover:border-white/25"
                    : "border-slate-200 bg-slate-50/70 hover:border-rose-300"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: it.warna }}
                />
                <div className="min-w-0">
                  <div className="font-bold truncate text-[11px]">{it.kode} {it.singkat}</div>
                  <div className="text-[10px] opacity-70 truncate">
                    {formatRupiahShort(it.totalNilaiDemo)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </SpotlightCard>
  );
}

/**
 * 2. Growing-from-Bottom Bar Chart for Kondisi Barang (with icons + labels for WCAG AA)
 */
export function KondisiBarChart({
  isDark,
  activeKondisi,
  onSelectKondisi,
}: {
  isDark: boolean;
  activeKondisi: string | null;
  onSelectKondisi: (k: string | null) => void;
}) {
  const reduced = useReducedMotion();
  const rows = EXECUTIVE_SUMMARY_DEMO.kondisiBreakdown;

  return (
    <SpotlightCard isDark={isDark} className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display text-sm font-bold">Kondisi Fisik Barang</h3>
          <p className="text-[11px] opacity-65">Baik, Rusak Ringan & Rusak Berat</p>
        </div>
        {activeKondisi && (
          <button
            type="button"
            onClick={() => onSelectKondisi(null)}
            className="text-[11px] font-bold text-amber-400 hover:underline"
          >
            Semua
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 items-end h-40 pt-2">
        {rows.map((r, idx) => {
          const active = activeKondisi === r.label;
          const Icon =
            r.label === "Baik"
              ? CheckCircle2
              : r.label === "Rusak Ringan"
              ? AlertTriangle
              : XCircle;
          return (
            <button
              key={r.label}
              type="button"
              onClick={() => onSelectKondisi(active ? null : r.label)}
              className="h-full flex flex-col justify-end items-center gap-2 group focus:outline-none"
            >
              <div className="font-display text-xs font-bold">{r.persen}%</div>
              <div
                className={`w-full h-24 rounded-xl flex items-end overflow-hidden p-1 border transition ${
                  active
                    ? "border-amber-400"
                    : isDark
                    ? "bg-white/[0.04] border-white/10"
                    : "bg-slate-100 border-slate-200"
                }`}
              >
                <motion.div
                  className="w-full rounded-lg"
                  style={{ backgroundColor: r.warna }}
                  initial={reduced ? { height: `${Math.max(14, r.persen)}%` } : { height: "0%" }}
                  animate={{ height: `${Math.max(14, r.persen)}%` }}
                  transition={{ duration: 0.65, delay: idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <div className="text-center">
                <div className="inline-flex items-center gap-1 text-[11px] font-bold">
                  <Icon className="w-3 h-3" style={{ color: r.warna }} />
                  <span className="truncate">{r.label}</span>
                </div>
                <div className="text-[10px] opacity-65">{formatNumber(r.jumlah)} unit</div>
              </div>
            </button>
          );
        })}
      </div>
    </SpotlightCard>
  );
}

/**
 * 3. Progressive Line Chart Penyusutan Tahun Berjalan with magnetic tooltip
 */
export function PenyusutanLineChart({ isDark }: { isDark: boolean }) {
  const reduced = useReducedMotion();
  const series = EXECUTIVE_SUMMARY_DEMO.penyusutanSeries;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 340;
  const height = 140;
  const padX = 24;
  const padY = 18;
  const maxVal = 280;
  const minVal = 150;

  const pts = series.map((d, i) => {
    const x = padX + (i / (series.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((d.bebanMiliar - minVal) / (maxVal - minVal)) * (height - padY * 2);
    return { ...d, x, y };
  });

  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaD = `${pathD} L ${pts[pts.length - 1].x} ${height - padY} L ${pts[0].x} ${height - padY} Z`;

  return (
    <SpotlightCard isDark={isDark} className="p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-display text-sm font-bold">Tren Penyusutan Tahun Berjalan</h3>
          <p className="text-[11px] opacity-65">Beban penyusutan BMD 2020–2026 (Miliar Rp)</p>
        </div>
        <span className="font-display text-xs font-bold text-amber-400">
          {hoverIdx !== null ? `TA ${pts[hoverIdx].tahun}: Rp ${pts[hoverIdx].bebanMiliar} M` : "TA 2026: Rp 248,6 M"}
        </span>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
          <defs>
            <linearGradient id="deprGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D4A24C" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#D4A24C" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Area fill */}
          <motion.path
            d={areaD}
            fill="url(#deprGrad)"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.25 }}
          />
          {/* Animated stroke line */}
          <motion.path
            d={pathD}
            fill="none"
            stroke="#D4A24C"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          />
          {pts.map((p, i) => (
            <g
              key={p.tahun}
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={hoverIdx === i ? 6 : 3.8}
                fill={hoverIdx === i ? "#F5C469" : "#8B1E2D"}
                stroke="#fff"
                strokeWidth="1.5"
              />
              <text
                x={p.x}
                y={height - 2}
                textAnchor="middle"
                fontSize="9.5"
                fill={isDark ? "#94a3b8" : "#64748b"}
              >
                {p.tahun}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </SpotlightCard>
  );
}

/**
 * 4. Horizontal 9-Stage Siklus BMD Stepper lighting up sequentially
 */
export function SiklusBmdStepper({
  isDark,
  activeStage,
  onSelectStage,
}: {
  isDark: boolean;
  activeStage: SiklusBmdStage | null;
  onSelectStage: (stage: SiklusBmdStage | null) => void;
}) {
  const reduced = useReducedMotion();
  const stages = EXECUTIVE_SUMMARY_DEMO.siklusBmd;

  return (
    <SpotlightCard isDark={isDark} className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-sm font-bold">
            Alur Siklus Pengelolaan BMD (9 Tahap Permendagri 19/2016)
          </h3>
          <p className="text-[11px] opacity-65">
            Klik tahapan untuk menyorot sebaran aset pada tahap tersebut di peta
          </p>
        </div>
        {activeStage && (
          <button
            type="button"
            onClick={() => onSelectStage(null)}
            className="text-xs font-bold text-amber-400 hover:underline"
          >
            Tampilkan Semua Tahap
          </button>
        )}
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="flex items-stretch gap-2 min-w-[920px]">
          {stages.map((st, idx) => {
            const active = activeStage === st.tahap;
            return (
              <motion.button
                key={st.tahap}
                type="button"
                onClick={() => onSelectStage(active ? null : st.tahap)}
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                className={`flex-1 min-h-[76px] p-3 rounded-xl border text-left transition relative ${
                  active
                    ? "bg-gradient-to-br from-[#8B1E2D] to-[#63131E] border-amber-400 text-white shadow-lg"
                    : isDark
                    ? "bg-white/[0.03] border-white/10 hover:border-amber-400/50 text-slate-200"
                    : "bg-slate-50 border-slate-200 hover:border-rose-400 text-slate-800"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center ${
                      active
                        ? "bg-amber-400 text-slate-950"
                        : "bg-amber-500/20 text-amber-400"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-display text-xs font-extrabold">
                    {formatNumber(st.jumlah)}
                  </span>
                </div>
                <div className="text-[11px] font-bold leading-tight">{st.tahap}</div>
                <div className="text-[10px] opacity-65 mt-0.5 line-clamp-1">{st.deskripsi}</div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </SpotlightCard>
  );
}
