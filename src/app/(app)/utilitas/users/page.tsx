"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { TambahUserDialog, type EditableUser } from "@/components/TambahUserDialog";
import { getLevelLabel } from "@/lib/format";

interface UserRow extends EditableUser {
  nm_grup: string;
  kd_bidang: string;
  kd_unit: string;
  kd_sub: string;
  kd_upb: string;
  ket: string;
  status: number;
  kunci: number;
}

export default function UsersPage() {
  const { user: currentUser, capability } = useAppContext();
  const isSuperAdmin = currentUser.id_grup === "01";

  const [q, setQ] = useState("");
  const [idGrup, setIdGrup] = useState("");
  const [groups, setGroups] = useState<{ id_grup: string; nm_grup: string }[]>([]);
  const [rows, setRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Add / Edit User Dialog
  const [openUserDialog, setOpenUserDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);

  // Dedicated Reset Password Dialog
  const [passTarget, setPassTarget] = useState<UserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState("");

  useEffect(() => {
    fetch("/api/reference?type=groups")
      .then((r) => r.json())
      .then((d) => setGroups(d.data || []));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams({ section: "users" });
    if (q) sp.set("q", q);
    if (idGrup) sp.set("id_grup", idGrup);
    const res = await fetch(`/api/utilitas?${sp.toString()}`);
    if (res.ok) setRows((await res.json()).rows || []);
    setLoading(false);
  }, [q, idGrup]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleField = async (target: UserRow, field: "status" | "kunci") => {
    const nextVal = Number(target[field]) === 1 ? 0 : 1;
    const res = await fetch("/api/utilitas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "users", id: target.id, [field]: nextVal }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Gagal memperbarui status user");
      return;
    }
    load();
  };

  const openPasswordModal = (target: UserRow) => {
    setPassTarget(target);
    setNewPassword("");
    setConfirmPassword("");
    setShowNewPass(false);
    setPassMsg("");
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passTarget) return;
    setPassMsg("");

    if (newPassword.trim().length < 4) {
      setPassMsg("ERR: Password minimal 4 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassMsg("ERR: Konfirmasi password tidak cocok.");
      return;
    }

    setPassSaving(true);
    const res = await fetch("/api/utilitas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "users", id: passTarget.id, password: newPassword.trim() }),
    });
    const json = await res.json().catch(() => ({}));
    setPassSaving(false);

    if (res.ok) {
      setPassMsg("OK: Password berhasil diperbarui (terenkripsi bcrypt).");
      setTimeout(() => {
        setPassTarget(null);
        setPassMsg("");
      }, 1200);
    } else {
      setPassMsg("ERR: " + (json.error || "Gagal memperbarui password"));
    }
  };

  const handleDeleteUser = async (target: UserRow) => {
    if (target.id === currentUser.id) {
      alert("Tidak dapat menghapus akun Anda sendiri yang sedang digunakan.");
      return;
    }
    if (!confirm(`Hapus akun user "${target.username}" (${target.nm_pengguna})?`)) return;
    const res = await fetch(`/api/utilitas?section=users&id=${target.id}`, { method: "DELETE" });
    if (res.ok) {
      load();
    } else {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Gagal menghapus user");
    }
  };

  if (!capability.canManageUsers) {
    return (
      <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
        Halaman Manajemen User hanya dapat diakses oleh Admin / Admin Super.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Manajemen User & Role SKPD
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola akun pengguna, ubah profil & hak akses, reset password, dan kunci akun lintas 11 role
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setOpenUserDialog(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tambah User Baru
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari username, nama pengguna, SKPD, UPB..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <select
          value={idGrup}
          onChange={(e) => setIdGrup(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="">Semua Grup Role (11 Role)</option>
          {groups.map((g) => (
            <option key={g.id_grup} value={g.id_grup}>
              {g.id_grup} — {g.nm_grup}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Username & Nama</th>
                <th className="px-4 py-3 text-left font-semibold">Grup Role</th>
                <th className="px-4 py-3 text-left font-semibold">Level & Lingkup SKPD/UPB</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                <th className="px-4 py-3 text-center font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-emerald-600" />
                  </td>
                </tr>
              ) : (
                rows.map((u) => {
                  const canEditTarget = isSuperAdmin || u.id_grup !== "01";
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{u.username}</span>
                          {u.id === currentUser.id && (
                            <span className="text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                              Anda
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">{u.nm_pengguna}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 font-semibold text-[11px]">
                          {u.id_grup} • {u.nm_grup}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-[260px]">
                        <div className="font-medium text-slate-800">{getLevelLabel(u.level)}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">
                          {u.ket || u.kd_upb || u.kd_unit || "-"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center space-x-1">
                        <button
                          type="button"
                          disabled={!canEditTarget}
                          onClick={() => toggleField(u, "status")}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border cursor-pointer disabled:opacity-50 ${
                            Number(u.status) === 1
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          {Number(u.status) === 1 ? "Aktif" : "Nonaktif"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          {canEditTarget && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUser(u);
                                setOpenUserDialog(true);
                              }}
                              className="p-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                              title="Edit Data User & Password"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canEditTarget && (
                            <button
                              type="button"
                              onClick={() => openPasswordModal(u)}
                              className="p-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                              title="Ubah Password"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canEditTarget && (
                            <button
                              type="button"
                              onClick={() => toggleField(u, "kunci")}
                              className={`p-1.5 rounded-lg border text-[11px] cursor-pointer ${
                                Number(u.kunci) === 1
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                              }`}
                              title={Number(u.kunci) === 1 ? "Buka Kunci" : "Kunci Akun"}
                            >
                              {Number(u.kunci) === 1 ? (
                                <Lock className="w-3.5 h-3.5" />
                              ) : (
                                <Unlock className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                          {isSuperAdmin && u.id !== currentUser.id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title="Hapus User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Dialog */}
      <TambahUserDialog
        open={openUserDialog}
        onClose={() => {
          setOpenUserDialog(false);
          setEditingUser(null);
        }}
        groups={groups}
        onSaved={load}
        editUser={editingUser}
      />

      {/* Dedicated Change Password Modal */}
      {passTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPassTarget(null);
          }}
        >
          <div className="bg-white rounded-xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-login-enter">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="font-bold text-sm">Ubah Password User</div>
                  <div className="text-[11px] text-slate-300">
                    {passTarget.username} — {passTarget.nm_pengguna}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPassTarget(null)}
                className="p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePassword} className="p-5 space-y-3.5 text-xs">
              {passMsg && (
                <div
                  className={`px-3 py-2 rounded-lg font-medium ${
                    passMsg.startsWith("OK:")
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  {passMsg.replace(/^(OK:|ERR:)\s*/, "")}
                </div>
              )}
              <div>
                <label htmlFor="reset-pass-new" className="block font-semibold text-slate-700 mb-1">
                  Password Baru *
                </label>
                <div className="relative">
                  <input
                    id="reset-pass-new"
                    type={showNewPass ? "text" : "password"}
                    required
                    minLength={4}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Masukkan password baru"
                    className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label
                  htmlFor="reset-pass-confirm"
                  className="block font-semibold text-slate-700 mb-1"
                >
                  Konfirmasi Password Baru *
                </label>
                <input
                  id="reset-pass-confirm"
                  type={showNewPass ? "text" : "password"}
                  required
                  minLength={4}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPassTarget(null)}
                  className="px-4 py-2 rounded-md bg-[#ff2b55] hover:bg-[#e11d48] text-white font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={passSaving}
                  className="px-5 py-2 rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] disabled:opacity-60 text-white font-semibold cursor-pointer"
                >
                  {passSaving ? "Menyimpan..." : "Simpan Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
