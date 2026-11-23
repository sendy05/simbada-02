"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { TrendingDown, TrendingUp } from "lucide-react";

/**
 * Animated SVG silhouette of traditional Batak Angkola "Bagas Godang"
 * Draws line-by-line (pathLength 0 -> 1) for loading and empty states.
 */
export function BagasGodangLoader({
  label = "Menyiapkan Peta Aset Hidup Bumi Tapsel...",
  compact = false,
  isDark = true,
}: {
  label?: string;
  compact?: boolean;
  isDark?: boolean;
}) {
  const reduced = useReducedMotion();
  const strokeMain = isDark ? "#D4A24C" : "#8B1E2D";
  const strokeAccent = isDark ? "#F5C469" : "#D4A24C";

  return (
    <div className={`flex flex-col items-center justify-center ${compact ? "py-6" : "py-14"} gap-4`}>
      <svg
        viewBox="0 0 220 130"
        className={compact ? "w-32 h-20" : "w-48 h-28"}
        fill="none"
        aria-label="Siluet Bagas Godang Tapanuli Selatan"
      >
        {/* Curved roof (Atap Bagas Godang) */}
        <motion.path
          d="M24 58 C54 48, 86 24, 110 10 C134 24, 166 48, 196 58 L178 68 L42 68 Z"
          stroke={strokeMain}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduced ? false : { pathLength: 0, opacity: 0.2 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Ridge ornament */}
        <motion.path
          d="M98 18 L110 4 L122 18 M54 58 H166"
          stroke={strokeAccent}
          strokeWidth="1.8"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, delay: 0.25, ease: "easeOut" }}
        />
        {/* Upper Angkola geometric frieze */}
        <motion.path
          d="M48 68 H172 V96 H48 Z"
          stroke={strokeMain}
          strokeWidth="2"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Diamond Ulos window carvings */}
        <motion.path
          d="M72 76 L80 82 L72 88 L64 82 Z M110 74 L120 82 L110 90 L100 82 Z M148 76 L156 82 L148 88 L140 82 Z"
          stroke={strokeAccent}
          strokeWidth="1.6"
          initial={reduced ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.55 }}
        />
        {/* Stilts (Tiang Rumah Adat) & Stairs */}
        <motion.path
          d="M58 96 V118 M84 96 V118 M136 96 V118 M162 96 V118 M98 96 L94 118 M122 96 L126 118 M96 104 H124 M95 111 H125 M32 118 H188"
          stroke={strokeMain}
          strokeWidth="2"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.65, delay: 0.5, ease: "easeOut" }}
        />
      </svg>
      <div className="text-center space-y-1">
        <p className={`text-xs font-semibold tracking-wide ${isDark ? "text-amber-200/90" : "text-rose-900"}`}>
          {label}
        </p>
        {!compact && (
          <div className="w-44 h-1.5 rounded-full overflow-hidden mx-auto skeleton-shimmer" />
        )}
      </div>
    </div>
  );
}

/**
 * Spotlight Glassmorphism Card:
 * Elevates gently and follows cursor with a warm Angkola gold/maroon radial glow.
 */
export function SpotlightCard({
  children,
  className = "",
  isDark = true,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  isDark?: boolean;
  onClick?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, visible: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSpot({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      visible: true,
    });
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, visible: false }))}
      onClick={onClick}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`relative overflow-hidden rounded-2xl border backdrop-blur-md transition-colors duration-300 ${
        isDark
          ? "bg-[#151821]/82 border-amber-200/12 text-slate-100 shadow-lg shadow-black/30"
          : "bg-white/86 border-rose-950/10 text-slate-900 shadow-md shadow-rose-950/5"
      } ${className}`}
    >
      {/* Cursor spotlight glow */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.visible ? 1 : 0,
          background: isDark
            ? `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, rgba(212, 162, 76, 0.16), rgba(139, 30, 45, 0.08) 45%, transparent 72%)`
            : `radial-gradient(260px circle at ${spot.x}px ${spot.y}px, rgba(139, 30, 45, 0.10), rgba(212, 162, 76, 0.08) 45%, transparent 72%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

/**
 * Accessible Ripple Button (>= 44px touch target)
 */
export function RippleButton({
  children,
  onClick,
  className = "",
  type = "button",
  ariaLabel,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  type?: "button" | "submit";
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now();
    setRipples((prev) => [...prev, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 550);
    onClick?.(e);
  };

  return (
    <button
      type={type}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={handleClick}
      className={`relative overflow-hidden min-h-[44px] inline-flex items-center justify-center gap-2 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-50 ${className}`}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="pointer-events-none absolute w-10 h-10 -ml-5 -mt-5 rounded-full bg-white/30 animate-ripple"
          style={{ left: r.x, top: r.y }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
}

/**
 * 60fps Count-Up KPI Number (Rp 1.234.567.890 or unit count) with animated trend pill
 */
export function CountUpMetric({
  value,
  mode = "rupiah",
  trend,
  compact = false,
}: {
  value: number;
  mode?: "rupiah" | "number";
  trend?: number;
  compact?: boolean;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const duration = 750;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  const formatted = (() => {
    if (mode === "number") {
      return new Intl.NumberFormat("id-ID").format(display);
    }
    if (compact) {
      const abs = Math.abs(display);
      if (abs >= 1_000_000_000_000) {
        return `Rp ${(display / 1_000_000_000_000).toFixed(2).replace(".", ",")} T`;
      }
      if (abs >= 1_000_000_000) {
        return `Rp ${(display / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
      }
    }
    return `Rp ${new Intl.NumberFormat("id-ID").format(display)}`;
  })();

  const isUp = (trend ?? 0) >= 0;

  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className="font-display font-bold tracking-tight tabular-nums">{formatted}</span>
      {typeof trend === "number" && (
        <motion.span
          initial={reduced ? false : { opacity: 0, y: isUp ? 6 : -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full border ${
            isUp
              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
              : "bg-amber-500/15 text-amber-400 border-amber-500/30"
          }`}
        >
          {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {isUp ? "+" : ""}
          {trend.toFixed(1).replace(".", ",")}%
        </motion.span>
      )}
    </div>
  );
}

/**
 * Hidden Easter Egg Overlay (5 clicks on [LOGO]):
 * Animated Ulos Angkola geometric ribbon tapestry celebration!
 */
export function UlosEasterEggOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 10, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-3xl overflow-hidden border border-amber-400/40 bg-[#141115] text-white shadow-2xl"
          >
            {/* Animated Ulos Angkola top weave */}
            <div className="h-5 bg-gradient-to-r from-[#8B1E2D] via-[#D4A24C] to-[#8B1E2D] relative overflow-hidden">
              <motion.div
                className="absolute inset-0 opacity-60"
                animate={{ x: ["-100%", "100%"] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.4) 10px, rgba(255,255,255,0.4) 20px)",
                }}
              />
            </div>

            <div className="p-7 text-center space-y-4">
              <BagasGodangLoader
                compact
                isDark
                label="Horas Tapanuli Selatan! Motif Ulos Angkola Terungkap"
              />
              <p className="text-xs text-slate-300 leading-relaxed">
                Terinspirasi dari filosofi <strong className="text-amber-300">Dalihan Na Tolu</strong> &{" "}
                <strong className="text-rose-300">Ulos Sadum Angkola</strong>: merah melambangkan keteguhan,
                hitam melambangkan wibawa tata kelola, dan emas melambangkan kesejahteraan Bumi Tapanuli Selatan.
              </p>
              <button
                onClick={onClose}
                className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-[#8B1E2D] to-[#A82436] hover:brightness-110 text-white text-xs font-bold border border-amber-400/40"
              >
                Tutup Apresiasi Budaya
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
