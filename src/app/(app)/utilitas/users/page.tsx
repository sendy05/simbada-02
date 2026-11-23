"use client";

import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Loader2, Lock, Plus, Search, Unlock, X } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { getLevelLabel } from "@/lib/format";

interface UserRow {
  id: number;
  username: string;
  nm_pengguna: string;
  level: string;
  id_grup: string;
  nm_grup: string;
  kd_unit: string;
  kd_sub: string;
  kd_upb: string;
  ket: string;
  status: number;
  kunci: number;
}

export default function UsersPage() {
  const { capability } = useAppContext();
  const [q, setQ] = useState("");
  const [idGrup, setIdGrup] = useState("");
  const [groups, setGroups] = useState<{ id_grup: string; nm_grup: string }[]>([]);
  const [rows, setRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    username: "",
    password: "",
    nm_pengguna: "",
    id_grup: "03",
    level: "2",
    kd_unit: "",
    kd_upb: "",
    ket: "",
  });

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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/utilitas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "users", ...form }),
    });
    if (res.ok) {
      setOpen(false);
      load();
    } else alert((await res.json()).error || "Gagal menambah user");
  };

  const toggleField = async (user: UserRow, field: "status" | "kunci") => {
    const nextVal = Number(user[field]) === 1 ? 0 : 1;
    await fetch("/api/utilitas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "users", id: user.id, [field]: nextVal }),
    });
    load();
  };

  const resetPass = async (user: UserRow) => {
    const newPass = prompt(`Masukkan password baru untuk ${user.username}:`);
    if (!newPass) return;
    await fetch("/api/utilitas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "users", id: user.id, password: newPass }),
    });
    alert("Password berhasil diperbarui (terenkripsi bcrypt).");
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
            Manajemen User & Role SKPD (U03)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            522 akun terdaftar lintas 11 role (Admin Super, Staff Aset, Kasi Aset, Operator SKPD, Operator Sekolah, BPK, Inspektorat)
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold self-start"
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
                rows.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-slate-900">{u.username}</div>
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
                        onClick={() => toggleField(u, "status")}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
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
                        <button
                          onClick={() => toggleField(u, "kunci")}
                          className={`p-1.5 rounded-lg border text-[11px] ${
                            Number(u.kunci) === 1
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-white text-slate-600 border-slate-200"
                          }`}
                          title={Number(u.kunci) === 1 ? "Buka Kunci" : "Kunci Akun"}
                        >
                          {Number(u.kunci) === 1 ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => resetPass(u)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                          title="Reset Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Tambah Akun Pengguna Baru</div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Username / NIP *</label>
                  <input
                    required
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama Lengkap *</label>
                  <input
                    required
                    value={form.nm_pengguna}
                    onChange={(e) => setForm({ ...form, nm_pengguna: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Role / Grup</label>
                  <select
                    value={form.id_grup}
                    onChange={(e) => setForm({ ...form, id_grup: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    {groups.map((g) => (
                      <option key={g.id_grup} value={g.id_grup}>
                        {g.id_grup} — {g.nm_grup}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Level Lingkup</label>
                  <select
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="1">Level 1 — Kabupaten / BPKPAD</option>
                    <option value="2">Level 2 — SKPD / Unit</option>
                    <option value="3">Level 3 — Sub Unit</option>
                    <option value="4">Level 4 — UPB / Sekolah</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kode Unit (SKPD)</label>
                  <input
                    value={form.kd_unit}
                    onChange={(e) => setForm({ ...form, kd_unit: e.target.value })}
                    placeholder="cth: 2.10.13.01"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kode UPB</label>
                  <input
                    value={form.kd_upb}
                    onChange={(e) => setForm({ ...form, kd_upb: e.target.value })}
                    placeholder="cth: 2.10.13.01.01.01"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold mb-1">Nama SKPD / Keterangan</label>
                  <input
                    value={form.ket}
                    onChange={(e) => setForm({ ...form, ket: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border">
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold">
                  Simpan User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
