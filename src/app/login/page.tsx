"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  KeyRound,
  Landmark,
  Loader2,
  ShieldCheck,
  User,
} from "lucide-react";

const YEARS = ["2026", "2025", "2024", "2023", "2022", "2021", "2020"];

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [tahun, setTahun] = useState("2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
        setError(data.error || "Login gagal");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-950">
      {/* Left Hero Panel */}
      <div className="hidden lg:flex lg:col-span-7 relative flex-col justify-between p-12 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950 text-white">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-teal-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center font-extrabold text-xl shadow-lg shadow-emerald-950/60">
            S
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight">
              SIMBADA Tapanuli Selatan
            </div>
            <div className="text-xs text-emerald-300/80">
              Badan Pengelola Keuangan, Pendapatan & Aset Daerah
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Upgrade Next.js + PostgreSQL 18 • Permendagri 108
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            Sistem Informasi Manajemen{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200">
              Barang Milik Daerah
            </span>
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            Pengelolaan aset tetap (KIB A–G), persediaan, pengadaan belanja modal,
            rekonsiliasi neraca, penyusutan, dan alur verifikasi SPM 3-tingkat
            terintegrasi untuk 11 peran pengguna di lingkungan Pemerintah Kabupaten
            Tapanuli Selatan.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              {
                icon: Landmark,
                title: "5,46 Juta Data Terintegrasi",
                desc: "KIB A–G, Stock Opname, Pengadaan & SPM",
              },
              {
                icon: ShieldCheck,
                title: "Alur Verifikasi 3-Tingkat",
                desc: "Staff Aset (V01) → Kasi (V02) → Admin Super (V03)",
              },
              {
                icon: Building2,
                title: "11 Role & 4 Level Scope",
                desc: "Kabupaten, SKPD, Sub Unit hingga UPB Sekolah",
              },
              {
                icon: CheckCircle2,
                title: "Audit Ready (BPK & APIP)",
                desc: "Mode Read-Only khusus BPK & Inspektorat Daerah",
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs"
              >
                <feat.icon className="w-4 h-4 text-emerald-400 mb-2" />
                <div className="text-xs font-bold text-white">{feat.title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{feat.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-500">
          © 2026 Pemerintah Kabupaten Tapanuli Selatan • BPKPAD Bidang Aset
        </div>
      </div>

      {/* Right Login Card */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-200/80 p-8">
          <div className="mb-7">
            <div className="lg:hidden flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-center">
                S
              </div>
              <div>
                <div className="font-bold text-slate-900">SIMBADA Tapsel v2.0</div>
                <div className="text-[11px] text-slate-500">Kab. Tapanuli Selatan</div>
              </div>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Masuk ke SIMBADA
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Gunakan akun SIMBADA SKPD/OPD atau BPKPAD Anda.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username / NIP
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username Anda"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tahun Anggaran
              </label>
              <select
                value={tahun}
                onChange={(e) => setTahun(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    Tahun Anggaran {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Memverifikasi...
                </>
              ) : (
                "Masuk Sistem"
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
            Hak akses menu & lingkup data SKPD/UPB disesuaikan otomatis berdasarkan
            Grup Role (<code className="text-slate-700 font-mono">admin_grup</code> &{" "}
            <code className="text-slate-700 font-mono">otori_menu_new</code>) di
            PostgreSQL.
          </div>
        </div>
      </div>
    </div>
  );
}
