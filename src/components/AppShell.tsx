"use client";

import React, { createContext, useContext, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  FileSpreadsheet,
  FileWarning,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  QrCode,
  RefreshCw,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  TrendingDown,
  Wrench,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/session";
import type { NavGroup, RoleCapability } from "@/lib/roles";
import { getLevelLabel } from "@/lib/format";

interface AppContextValue {
  user: SessionUser;
  menu: NavGroup[];
  capability: RoleCapability;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used inside AppShell");
  return ctx;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ShieldCheck,
  ShoppingCart,
  Landmark,
  Package,
  ClipboardList,
  ArrowLeftRight,
  Wrench,
  FileWarning,
  Trash2,
  RefreshCw,
  TrendingDown,
  FileSpreadsheet,
  FileBarChart,
  Scale,
  Building2,
  Layers,
  Settings,
};

const YEARS = ["2026", "2025", "2024", "2023", "2022", "2021", "2020"];

export function AppShell({
  user: initialUser,
  menu,
  capability,
  children,
}: {
  user: SessionUser;
  menu: NavGroup[];
  capability: RoleCapability;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [passModal, setPassModal] = useState(false);
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [passMsg, setPassMsg] = useState("");

  const sidebarGroups = menu.filter((g) => g.placement === "sidebar");
  const topbarGroups = menu.filter((g) => g.placement === "topbar");

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    sidebarGroups.slice(0, 2).forEach((g) => {
      init[g.id] = true;
    });
    return init;
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleYearChange = async (tahun: string) => {
    setUser((prev) => ({ ...prev, tahun }));
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tahun }),
    });
    router.refresh();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg("");
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ old_password: oldPass, new_password: newPass }),
    });
    const json = await res.json();
    if (res.ok) {
      setPassMsg("OK: " + json.message);
      setOldPass("");
      setNewPass("");
      setTimeout(() => {
        setPassModal(false);
        setPassMsg("");
      }, 1500);
    } else {
      setPassMsg("ERR: " + (json.error || "Gagal"));
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#1b2a38] text-slate-200">
      {/* Brand Header */}
      <div className="px-4 py-3.5 border-b border-slate-700/70 bg-[#15222e] flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow font-extrabold text-white text-base">
            S
          </div>
          <div>
            <div className="font-bold text-white tracking-tight leading-tight flex items-center gap-1.5 text-sm">
              SIMBADA
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                v2.0
              </span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Sistem Informasi Manajemen Barang Daerah
            </p>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role & Scope Card */}
      <div className="px-4 py-3 border-b border-slate-700/60 bg-[#182633]">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 truncate">
            {user.nm_grup}
          </span>
          {capability.isReadOnly && (
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
              <Lock className="w-2.5 h-2.5" /> Read-Only
            </span>
          )}
        </div>
        <div className="text-xs text-white font-semibold truncate">{user.nm_pengguna}</div>
        <div className="text-[11px] text-slate-400 truncate mt-0.5">
          {getLevelLabel(user.level)} • {user.ket || user.kd_upb || "BPKPAD"}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${
            pathname === "/"
              ? "bg-gradient-to-r from-[#8B1E2D] to-[#A82436] text-white shadow-sm border border-amber-400/30"
              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
          }`}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" />
          <span>Beranda Peta Hidup</span>
        </Link>

        <Link
          href="/opname-lapangan"
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${
            pathname === "/opname-lapangan"
              ? "bg-gradient-to-r from-[#8B1E2D] to-[#A82436] text-white shadow-sm border border-amber-400/30"
              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
          }`}
        >
          <QrCode className="w-4 h-4 shrink-0 text-amber-400" />
          <span>Opname Lapangan (QR)</span>
        </Link>

        {sidebarGroups.map((group) => {
          const Icon = ICON_MAP[group.icon] || Layers;
          const isOpen = !!openGroups[group.id];
          const hasActive = group.items.some((it) => {
            const base = it.href.split("?")[0];
            return base !== "/" && pathname.startsWith(base);
          });

          return (
            <div key={group.id} className="pt-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  hasActive
                    ? "text-emerald-300 bg-slate-800/80"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/50"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate">{group.label}</span>
                </span>
                {isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                )}
              </button>

              {isOpen && (
                <div className="mt-0.5 ml-3 pl-3 border-l border-slate-700/80 space-y-0.5">
                  {group.items.map((item) => {
                    const base = item.href.split("?")[0];
                    const active = base !== "/" && pathname === base;
                    return (
                      <Link
                        key={`${group.id}-${item.kode}-${item.label}`}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`block px-2.5 py-1.5 rounded-md text-xs transition truncate ${
                          active
                            ? "bg-emerald-600/20 text-emerald-300 font-semibold border border-emerald-500/30"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/70"
                        }`}
                        title={item.label}
                      >
                        <span className="text-[10px] font-mono text-slate-500 mr-1.5">
                          {item.kode}
                        </span>
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Mobile fallback for Master/Pengaturan */}
        <div className="lg:hidden pt-3 mt-3 border-t border-slate-700/70 space-y-1">
          {topbarGroups.map((g) => (
            <div key={g.id} className="space-y-0.5">
              <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400">
                {g.label}
              </div>
              {g.items.map((it) => (
                <Link
                  key={it.kode}
                  href={it.href}
                  onClick={() => setMobileOpen(false)}
                  className="block px-4 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  {it.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </nav>

      <div className="p-3 border-t border-slate-700/70">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-300 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-900/50 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <AppContext.Provider value={{ user, menu, capability }}>
      <div className="min-h-screen flex bg-slate-100/70">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen no-print">
          {SidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex no-print">
            <div className="w-72 max-w-[85vw] h-full shadow-2xl">{SidebarContent}</div>
            <div
              className="flex-1 bg-slate-900/60 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Dark Navy Topbar matching live SIMBADA Tapsel with Master Lokasi, Master Akun, Pengaturan dropdowns */}
          <header className="sticky top-0 z-30 h-14 bg-[#1e2e3e] text-slate-100 border-b border-slate-700/70 px-4 lg:px-6 flex items-center justify-between gap-3 no-print shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-700"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white truncate">
                  Pemerintah Kabupaten Tapanuli Selatan
                </div>
                <div className="text-[11px] text-slate-300/80 truncate hidden sm:block">
                  BPKPAD — Penatausahaan Aset Tetap & Barang Persediaan (Permendagri 108)
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Top-Right Dropdown Menus: Master Lokasi (A), Master Akun (B), Pengaturan (U) */}
              <div className="hidden lg:flex items-center gap-1 relative">
                {topbarGroups.map((group) => {
                  const Icon = ICON_MAP[group.icon] || Settings;
                  const isOpen = openDropdown === group.id;
                  return (
                    <div key={group.id} className="relative">
                      <button
                        type="button"
                        onClick={() => setOpenDropdown(isOpen ? null : group.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                          isOpen
                            ? "bg-slate-700 text-white"
                            : "text-slate-200 hover:bg-slate-700/70 hover:text-white"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{group.label}</span>
                        <ChevronDown className="w-3 h-3 opacity-70" />
                      </button>

                      {isOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setOpenDropdown(null)}
                          />
                          <div className="absolute right-0 mt-1.5 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-slate-800">
                            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                              {group.label}
                            </div>
                            {group.items.map((item) => (
                              <Link
                                key={item.kode}
                                href={item.href}
                                onClick={() => setOpenDropdown(null)}
                                className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition"
                              >
                                <span className="font-mono text-[10px] text-slate-400">
                                  {item.kode}
                                </span>
                                <span>{item.label}</span>
                              </Link>
                            ))}
                            {group.id === "U" && (
                              <div className="mt-1 pt-1 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenDropdown(null);
                                    setPassModal(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                                  Ganti Password
                                </button>
                                <button
                                  type="button"
                                  onClick={handleLogout}
                                  className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  Log Out
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Tahun Anggaran Switcher */}
              <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1">
                <span className="text-[11px] font-semibold text-slate-400">TA</span>
                <select
                  value={user.tahun}
                  onChange={(e) => handleYearChange(e.target.value)}
                  className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y} className="text-slate-900">
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      {/* Ganti Password Modal */}
      {passModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#1e2e3e] text-white flex items-center justify-between">
              <div className="font-bold text-sm">Ganti Password Akun ({user.username})</div>
              <button onClick={() => setPassModal(false)} className="p-1.5 rounded-lg hover:bg-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="p-6 space-y-3 text-xs">
              {passMsg && (
                <div
                  className={`p-3 rounded-xl font-semibold ${
                    passMsg.startsWith("OK:")
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  {passMsg.replace(/^(OK|ERR):\s*/, "")}
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Password Lama</label>
                <input
                  type="password"
                  required
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Password Baru (min. 6 karakter)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPassModal(false)} className="px-4 py-2 rounded-xl border">
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">
                  Simpan Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}
