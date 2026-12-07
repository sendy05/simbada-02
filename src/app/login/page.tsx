"use client";

import React, { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";

const YEARS = ["2026", "2025", "2024", "2023", "2022", "2021", "2020"];

const MAP_NODES = [
  { name: "Sipirok", x: 52, y: 36, color: "#10B981", delay: 0.1 },
  { name: "Batang Toru", x: 26, y: 50, color: "#D4A24C", delay: 0.25 },
  { name: "Arse", x: 68, y: 28, color: "#10B981", delay: 0.4 },
  { name: "Marancar", x: 41, y: 43, color: "#F59E0B", delay: 0.55 },
  { name: "Angkola Barat", x: 46, y: 59, color: "#10B981", delay: 0.7 },
  { name: "Angkola Timur", x: 63, y: 55, color: "#D4A24C", delay: 0.85 },
  { name: "Sayur Matinggi", x: 76, y: 86, color: "#10B981", delay: 1.0 },
  { name: "Muara Batang Toru", x: 15, y: 65, color: "#38BDF8", delay: 1.15 },
];

const FEATURE_CARDS = [
  {
    icon: Landmark,
    title: "Peta Aset Hidup Bumi Tapsel",
    desc: "Visualisasi spasial 15 kecamatan & relasi induk–turunan",
  },
  {
    icon: ShieldCheck,
    title: "Rekonsiliasi SPM 3-Tingkat",
    desc: "Staff Aset (V01) → Kasubid (V03) → Kabid (V02)",
  },
  {
    icon: Building2,
    title: "11 Role & 4 Level Lingkup",
    desc: "Kabupaten, SKPD, Sub Unit hingga UPB Sekolah",
  },
  {
    icon: CheckCircle2,
    title: "Opname Lapangan QR & Audit",
    desc: "Mode HP satu tangan & mode baca khusus BPK/Inspektorat",
  },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduced = useReducedMotion();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [tahun, setTahun] = useState("2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [successUser, setSuccessUser] = useState<{
    nm_pengguna: string;
    nm_grup: string;
  } | null>(null);

  // Cursor spotlight state for the glassmorphism login card
  const cardRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 180, y: 120, active: false });

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, tahun }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Username atau password tidak sesuai");
        setShakeKey((k) => k + 1);
        setLoading(false);
        return;
      }

      setSuccessUser({
        nm_pengguna: data.user?.nm_pengguna || username,
        nm_grup: data.user?.nm_grup || "Pengguna SIMBADA",
      });

      const nextPath = searchParams.get("next") || "/";
      const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

      setTimeout(() => {
        router.push(safeNext);
        router.refresh();
      }, reduced ? 150 : 950);
    } catch {
      setError("Tidak dapat terhubung ke server SIMBADA");
      setShakeKey((k) => k + 1);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden ulos-texture-dark text-slate-100 grid lg:grid-cols-12">
      {/* Animated Floating Ambient Aurora Orbs */}
      {!reduced && (
        <>
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, 36, -18, 0], y: [0, -28, 20, 0], scale: [1, 1.08, 0.96, 1] }}
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none fixed -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-[#8B1E2D]/30 blur-3xl"
          />
          <motion.div
            aria-hidden="true"
            animate={{ x: [0, -30, 22, 0], y: [0, 24, -20, 0], scale: [1, 0.94, 1.07, 1] }}
            transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none fixed -bottom-36 right-[-6rem] w-[32rem] h-[32rem] rounded-full bg-[#D4A24C]/18 blur-3xl"
          />
          <motion.div
            aria-hidden="true"
            animate={{ opacity: [0.15, 0.3, 0.15] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[26rem] h-[26rem] rounded-full bg-emerald-500/10 blur-3xl"
          />
        </>
      )}

      {/* LEFT CINEMATIC SHOWCASE PANEL */}
      <div className="hidden lg:flex lg:col-span-7 relative flex-col justify-between p-10 xl:p-14 border-r border-amber-200/10">
        {/* Top Brand Row with Official Logos */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 animate-login-enter">
          <div className="flex items-center gap-3.5">
            <motion.div
              whileHover={reduced ? undefined : { scale: 1.06, rotate: -2 }}
              transition={{ type: "spring", stiffness: 320, damping: 20 }}
              className="w-13 h-13 p-1.5 rounded-2xl bg-white/95 border border-amber-400/50 flex items-center justify-center shadow-lg shadow-black/40"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-tapsel.png"
                alt="Logo Pemerintah Kabupaten Tapanuli Selatan"
                className="w-full h-full object-contain"
              />
            </motion.div>
            <div>
              <div className="font-display font-bold text-base tracking-tight text-white flex items-center gap-2">
                PEMKAB TAPANULI SELATAN
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
                  v2.0
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Badan Pengelola Keuangan, Pendapatan & Aset Daerah (BPKPAD)
              </div>
            </div>
          </div>

          {/* Partner Branding Pills: SIMBADA + SINERGI Tapsel Bangkit */}
          <div className="flex items-center gap-2.5">
            <motion.div
              whileHover={reduced ? undefined : { y: -2, scale: 1.03 }}
              className="h-11 px-3 py-1.5 rounded-xl bg-white/95 border border-amber-300/40 shadow-md flex items-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-simbada.png"
                alt="Logo SIMBADA"
                className="h-7 w-auto object-contain"
              />
            </motion.div>
            <motion.div
              whileHover={reduced ? undefined : { y: -2, scale: 1.03 }}
              className="h-11 px-3 py-1.5 rounded-xl bg-white/95 border border-amber-300/40 shadow-md flex items-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/stbbangkit.png"
                alt="Logo SINERGI Tapsel Bangkit"
                className="h-7 w-auto object-contain"
              />
            </motion.div>
          </div>
        </div>

        {/* Center Hero + Live Tapsel Map Constellation Preview */}
        <div
          className="relative z-10 my-auto py-8 space-y-6 max-w-2xl animate-login-enter"
          style={{ animationDelay: "90ms" }}
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Peta Aset Hidup Bumi Tapanuli Selatan • Permendagri 108
          </div>

          <h1 className="font-display text-4xl xl:text-5xl font-bold tracking-tight leading-[1.12] text-white">
            Tata Kelola{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-[#D4A24C] to-rose-300">
              Barang Milik Daerah
            </span>{" "}
            yang Hidup & Akuntabel
          </h1>

          <p className="text-sm text-slate-300/90 leading-relaxed max-w-xl">
            Pantau sebaran aset tetap (KIB A–G), persediaan, belanja modal, penyusutan, dan
            alur rekonsiliasi SPM 3-tingkat secara real-time di seluruh 15 kecamatan Kabupaten
            Tapanuli Selatan.
          </p>

          {/* Animated Mini Constellation Map + Feature Grid */}
          <div className="rounded-2xl border border-amber-200/15 bg-white/[0.03] backdrop-blur-md p-4 flex items-center gap-5">
            <svg viewBox="0 0 100 100" className="w-28 h-28 shrink-0">
              <path
                d="M54 6 L84 14 L88 30 L76 52 L82 78 L78 95 L54 93 L36 82 L10 66 L18 46 L38 35 L48 18 Z"
                fill="rgba(139, 30, 45, 0.22)"
                stroke="rgba(212, 162, 76, 0.65)"
                strokeWidth="1.2"
              />
              {MAP_NODES.slice(1, 6).map((n) => (
                <line
                  key={n.name}
                  x1={52}
                  y1={36}
                  x2={n.x}
                  y2={n.y}
                  stroke="#D4A24C"
                  strokeOpacity="0.55"
                  strokeWidth="0.75"
                  className="parent-child-line"
                />
              ))}
              {MAP_NODES.map((n) => (
                <g key={n.name}>
                  {!reduced && (
                    <motion.circle
                      cx={n.x}
                      cy={n.y}
                      r={2.2}
                      fill="none"
                      stroke={n.color}
                      strokeWidth="0.9"
                      animate={{ r: [2, 6.2], opacity: [0.85, 0] }}
                      transition={{
                        duration: 2.4,
                        repeat: Infinity,
                        delay: n.delay,
                        ease: "easeOut",
                      }}
                    />
                  )}
                  <circle cx={n.x} cy={n.y} r={2.2} fill={n.color} stroke="#fff" strokeWidth="0.5" />
                </g>
              ))}
            </svg>

            <div className="grid grid-cols-2 gap-2.5 flex-1">
              {FEATURE_CARDS.map((feat) => (
                <motion.div
                  key={feat.title}
                  whileHover={reduced ? undefined : { y: -2 }}
                  className="p-2.5 rounded-xl bg-black/25 border border-white/10 hover:border-amber-400/35 transition"
                >
                  <feat.icon className="w-4 h-4 text-amber-400 mb-1" />
                  <div className="text-[11px] font-bold text-white leading-tight">{feat.title}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{feat.desc}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-500">
          <span>© 2026 Pemerintah Kabupaten Tapanuli Selatan • BPKPAD Bidang Aset</span>
          <span className="inline-flex items-center gap-1 text-amber-300/70">
            <MapPin className="w-3 h-3" /> Sipirok — Bumi Dalihan Na Tolu
          </span>
        </div>
      </div>

      {/* RIGHT GLASSMORPHISM LOGIN PANEL */}
      <div className="lg:col-span-5 relative z-10 flex items-center justify-center p-5 sm:p-10">
        <motion.div
          key={shakeKey}
          ref={cardRef}
          onMouseMove={handleCardMove}
          onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
          initial={false}
          animate={
            shakeKey > 0 && !reduced
              ? { x: [0, -9, 9, -6, 6, -2, 2, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.42 }}
          className="relative w-full max-w-md rounded-3xl overflow-hidden border border-amber-200/20 bg-[#151821]/85 backdrop-blur-xl shadow-2xl shadow-black/60 animate-login-enter"
        >
          {/* Animated Ulos Angkola top accent ribbon */}
          <div className="h-1.5 bg-gradient-to-r from-[#8B1E2D] via-[#D4A24C] to-[#8B1E2D] relative overflow-hidden">
            {!reduced && (
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent w-1/2"
                animate={{ x: ["-100%", "260%"] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
          </div>

          {/* Cursor Spotlight Radial Glow */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: spot.active ? 1 : 0,
              background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, rgba(212, 162, 76, 0.16), rgba(139, 30, 45, 0.08) 45%, transparent 72%)`,
            }}
          />

          <div className="relative z-10 p-7 sm:p-8">
            <AnimatePresence mode="wait">
              {successUser ? (
                /* CINEMATIC LOGIN SUCCESS OVERLAY */
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="py-10 text-center space-y-5"
                >
                  <svg viewBox="0 0 84 84" className="w-20 h-20 mx-auto">
                    <motion.circle
                      cx="42"
                      cy="42"
                      r="36"
                      fill="rgba(16, 185, 129, 0.15)"
                      stroke="#10B981"
                      strokeWidth="3.5"
                      initial={reduced ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.42, ease: "easeOut" }}
                    />
                    <motion.path
                      d="M26 43 L37 54 L59 30"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={reduced ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.36, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </svg>

                  <div className="space-y-1.5">
                    <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">
                      Autentikasi Berhasil • TA {tahun}
                    </span>
                    <h2 className="font-display text-xl font-bold text-white">
                      Horas, {successUser.nm_pengguna}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Peran: <strong className="text-amber-300">{successUser.nm_grup}</strong>
                    </p>
                  </div>

                  <div className="w-44 h-1.5 rounded-full overflow-hidden mx-auto skeleton-shimmer" />
                  <p className="text-[11px] text-slate-400">
                    Membuka Peta Aset Hidup Bumi Tapanuli Selatan...
                  </p>
                </motion.div>
              ) : (
                /* MAIN LOGIN FORM */
                <motion.div
                  key="form"
                  initial={false}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  {/* Official 3-Logo Strip inside Login Card (visible on Desktop & Mobile) */}
                  <div className="mb-5 p-2.5 rounded-2xl bg-white/95 border border-amber-400/40 shadow-md flex items-center justify-between gap-2">
                    <motion.div
                      whileHover={reduced ? undefined : { scale: 1.08 }}
                      className="flex items-center justify-center px-1.5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/logo-tapsel.png"
                        alt="Logo Kabupaten Tapanuli Selatan"
                        className="h-10 w-auto object-contain"
                      />
                    </motion.div>
                    <span className="h-7 w-px bg-slate-200 shrink-0" />
                    <motion.div
                      whileHover={reduced ? undefined : { scale: 1.05 }}
                      className="flex items-center justify-center flex-1 px-1"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/logo-simbada.png"
                        alt="Logo SIMBADA"
                        className="h-7 sm:h-8 w-auto object-contain"
                      />
                    </motion.div>
                    <span className="h-7 w-px bg-slate-200 shrink-0" />
                    <motion.div
                      whileHover={reduced ? undefined : { scale: 1.05 }}
                      className="flex items-center justify-center flex-1 px-1"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/stbbangkit.png"
                        alt="Logo SINERGI Tapsel Bangkit"
                        className="h-6 sm:h-7 w-auto object-contain"
                      />
                    </motion.div>
                  </div>

                  {/* Animated Mini Bagas Godang Crest */}
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                        Masuk ke SIMBADA
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Gunakan akun resmi SKPD/OPD atau BPKPAD Anda.
                      </p>
                    </div>

                    {/* Subtle Bagas Godang roof icon */}
                    <svg viewBox="0 0 64 42" className="w-14 h-10 shrink-0 hidden sm:block" fill="none">
                      <path
                        d="M6 26 C18 22, 26 12, 32 5 C38 12, 46 22, 58 26 L50 31 H14 Z"
                        stroke="#D4A24C"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M16 31 V39 M48 31 V39 M10 39 H54"
                        stroke="#A82436"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>

                  {/* Animated Error Banner */}
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: -6, height: 0 }}
                        className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs font-medium text-rose-200"
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Username */}
                    <div>
                      <label htmlFor="login-username" className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Username / NIP
                      </label>
                      <div className="relative group">
                        <User className="w-4 h-4 text-slate-400 group-focus-within:text-amber-400 transition absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-username"
                          name="username"
                          type="text"
                          required
                          autoComplete="username"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Masukkan username Anda"
                          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-black/35 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400/70 transition"
                        />
                      </div>
                    </div>

                    {/* Password with Show/Hide toggle */}
                    <div>
                      <label htmlFor="login-password" className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Password
                      </label>
                      <div className="relative group">
                        <KeyRound className="w-4 h-4 text-slate-400 group-focus-within:text-amber-400 transition absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-password"
                          name="password"
                          type={showPass ? "text" : "password"}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full min-h-[46px] pl-10 pr-12 py-2.5 rounded-xl bg-black/35 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400/70 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((v) => !v)}
                          aria-label={showPass ? "Sembunyikan password" : "Tampilkan password"}
                          className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-300 transition"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Tahun Anggaran */}
                    <div>
                      <label htmlFor="login-tahun" className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Tahun Anggaran
                      </label>
                      <div className="relative group">
                        <Calendar className="w-4 h-4 text-slate-400 group-focus-within:text-amber-400 transition absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          id="login-tahun"
                          name="tahun"
                          value={tahun}
                          onChange={(e) => setTahun(e.target.value)}
                          className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-black/35 border border-white/15 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400/70 transition cursor-pointer"
                        >
                          {YEARS.map((y) => (
                            <option key={y} value={y} className="bg-[#151821] text-white">
                              Tahun Anggaran {y}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Submit CTA Button with shimmer hover */}
                    <div className="pt-1">
                      <motion.button
                        type="submit"
                        disabled={loading}
                        whileHover={reduced ? undefined : { scale: 1.015 }}
                        whileTap={reduced ? undefined : { scale: 0.985 }}
                        className="relative overflow-hidden w-full min-h-[48px] px-5 rounded-xl bg-gradient-to-r from-[#8B1E2D] via-[#A82436] to-[#8B1E2D] text-white font-display font-bold text-sm tracking-wide border border-amber-400/40 shadow-lg shadow-rose-950/60 flex items-center justify-center gap-2 transition disabled:opacity-60 group"
                      >
                        {!reduced && (
                          <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-amber-200/25 to-transparent" />
                        )}
                        {loading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                            <span>Memverifikasi Akun...</span>
                          </>
                        ) : (
                          <>
                            <span>Masuk ke Peta Aset</span>
                            <ArrowRight className="w-4 h-4 text-amber-300 group-hover:translate-x-1 transition-transform" />
                          </>
                        )}
                      </motion.button>
                    </div>
                  </form>

                  <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-slate-400 leading-relaxed">
                    Jika belum memiliki akun, silakan melapor ke{" "}
                    <span className="text-amber-200/90 font-medium">
                      BPKPAD Kabupaten Tapanuli Selatan
                    </span>
                    . Hak akses menu dan lingkup SKPD/UPB disesuaikan otomatis sesuai peran.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen ulos-texture-dark flex items-center justify-center text-amber-200 text-xs">
          Memuat halaman login SIMBADA...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
