"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckSquare, Eye, EyeOff, Loader2, X } from "lucide-react";

interface BidangRow {
  kd_bidang: string;
  nm_bidang: string;
}
interface UnitRow {
  kd_bidang: string;
  kd_unit: string;
  nm_unit: string;
}
interface SubUnitRow {
  kd_unit: string;
  kd_sub: string;
  nm_sub_unit: string;
}
interface UpbRow {
  kd_sub: string;
  kd_upb: string;
  nm_upb: string;
}
interface GroupRow {
  id_grup: string;
  nm_grup: string;
}

export interface EditableUser {
  id: number;
  username: string;
  nm_pengguna: string;
  level: string;
  id_grup: string;
  kd_bidang?: string;
  kd_unit?: string;
  kd_sub?: string;
  kd_upb?: string;
  ket?: string;
}

interface TambahUserDialogProps {
  open: boolean;
  onClose: () => void;
  groups: GroupRow[];
  onSaved: () => void;
  editUser?: EditableUser | null;
}

export function TambahUserDialog({
  open,
  onClose,
  groups,
  onSaved,
  editUser = null,
}: TambahUserDialogProps) {
  const isEdit = Boolean(editUser);

  const [bidangList, setBidangList] = useState<BidangRow[]>([]);
  const [unitList, setUnitList] = useState<UnitRow[]>([]);
  const [subUnitList, setSubUnitList] = useState<SubUnitRow[]>([]);
  const [upbList, setUpbList] = useState<UpbRow[]>([]);

  const [nmPengguna, setNmPengguna] = useState("");
  const [kdBidang, setKdBidang] = useState("");
  const [kdUnit, setKdUnit] = useState("");
  const [kdSub, setKdSub] = useState("");
  const [kdUpb, setKdUpb] = useState("");
  const [idGrup, setIdGrup] = useState("03");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [level, setLevel] = useState("2");

  const [loadingInit, setLoadingInit] = useState(false);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [loadingUpbs, setLoadingUpbs] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Track initial pre-fill codes when opening in edit mode so cascading selects pick them once
  const prefUnitRef = useRef("");
  const prefSubRef = useRef("");
  const prefUpbRef = useRef("");

  // Reset form & load Bidang list on open
  useEffect(() => {
    if (!open) return;
    let active = true;

    setNmPengguna(editUser?.nm_pengguna?.trim() || "");
    setUsername(editUser?.username?.trim() || "");
    setPassword("");
    setShowPassword(false);
    setIdGrup(editUser?.id_grup?.trim() || "03");
    setLevel(editUser?.level?.trim() || "2");
    setErrorMsg("");
    setLoadingInit(true);

    const uUnit = editUser?.kd_unit?.trim() || "";
    const uSub = editUser?.kd_sub?.trim() || "";
    const uUpb = editUser?.kd_upb?.trim() || "";
    const uBid =
      editUser?.kd_bidang?.trim() ||
      (uUnit.split(".").length >= 3 ? uUnit.split(".")[2] : "") ||
      (uUpb.split(".").length >= 3 ? uUpb.split(".")[2] : "");

    prefUnitRef.current = uUnit;
    prefSubRef.current = uSub;
    prefUpbRef.current = uUpb;

    fetch("/api/reference?type=bidang")
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows: BidangRow[] = json.data || [];
        setBidangList(rows);
        const preferred =
          (uBid && rows.find((b) => b.kd_bidang === uBid)?.kd_bidang) ||
          rows.find((b) => b.kd_bidang === "01")?.kd_bidang ||
          rows[0]?.kd_bidang ||
          "";
        setKdBidang(preferred);
        setLoadingInit(false);
      })
      .catch(() => {
        if (active) setLoadingInit(false);
      });

    return () => {
      active = false;
    };
  }, [open, editUser]);

  // Cascade 1: Bidang -> Unit
  useEffect(() => {
    if (!open || !kdBidang) {
      setUnitList([]);
      setKdUnit("");
      return;
    }
    let active = true;
    setLoadingUnits(true);
    fetch(`/api/reference?type=units&kd_bidang=${encodeURIComponent(kdBidang)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows: UnitRow[] = json.data || [];
        setUnitList(rows);
        const pref = prefUnitRef.current;
        const matched = pref && rows.find((u) => u.kd_unit === pref)?.kd_unit;
        if (matched) {
          prefUnitRef.current = "";
          setKdUnit(matched);
        } else {
          setKdUnit(rows[0]?.kd_unit || "");
        }
        setLoadingUnits(false);
      })
      .catch(() => {
        if (active) setLoadingUnits(false);
      });
    return () => {
      active = false;
    };
  }, [open, kdBidang]);

  // Cascade 2: Unit -> Sub Unit
  useEffect(() => {
    if (!open || !kdUnit) {
      setSubUnitList([]);
      setKdSub("");
      return;
    }
    let active = true;
    setLoadingSubs(true);
    fetch(`/api/reference?type=sub_units&kd_unit=${encodeURIComponent(kdUnit)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows: SubUnitRow[] = json.data || [];
        setSubUnitList(rows);
        const pref = prefSubRef.current;
        const matched = pref && rows.find((s) => s.kd_sub === pref)?.kd_sub;
        if (matched) {
          prefSubRef.current = "";
          setKdSub(matched);
        } else {
          setKdSub(rows[0]?.kd_sub || "");
        }
        setLoadingSubs(false);
      })
      .catch(() => {
        if (active) setLoadingSubs(false);
      });
    return () => {
      active = false;
    };
  }, [open, kdUnit]);

  // Cascade 3: Sub Unit -> UPB
  useEffect(() => {
    if (!open || !kdSub) {
      setUpbList([]);
      setKdUpb("");
      return;
    }
    let active = true;
    setLoadingUpbs(true);
    fetch(`/api/reference?type=upbs&kd_sub=${encodeURIComponent(kdSub)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows: UpbRow[] = json.data || [];
        setUpbList(rows);
        const pref = prefUpbRef.current;
        const matched = pref && rows.find((u) => u.kd_upb === pref)?.kd_upb;
        if (matched) {
          prefUpbRef.current = "";
          setKdUpb(matched);
        } else {
          setKdUpb(rows[0]?.kd_upb || "");
        }
        setLoadingUpbs(false);
      })
      .catch(() => {
        if (active) setLoadingUpbs(false);
      });
    return () => {
      active = false;
    };
  }, [open, kdSub]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!nmPengguna.trim() || !username.trim()) {
      setErrorMsg("Nama Pengguna dan Username wajib diisi.");
      return;
    }
    if (!isEdit && !password.trim()) {
      setErrorMsg("Password wajib diisi untuk user baru.");
      return;
    }

    const selectedUpbObj = upbList.find((u) => u.kd_upb === kdUpb);
    const selectedSubObj = subUnitList.find((s) => s.kd_sub === kdSub);
    const selectedUnitObj = unitList.find((u) => u.kd_unit === kdUnit);
    const ket =
      selectedUpbObj?.nm_upb ||
      selectedSubObj?.nm_sub_unit ||
      selectedUnitObj?.nm_unit ||
      editUser?.ket ||
      "";

    setSaving(true);
    try {
      const res = await fetch("/api/utilitas", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "users",
          ...(isEdit ? { id: editUser!.id } : {}),
          nm_pengguna: nmPengguna.trim(),
          kd_bidang: kdBidang,
          kd_unit: kdUnit,
          kd_sub: kdSub,
          kd_upb: kdUpb,
          id_grup: idGrup,
          username: username.trim(),
          ...(password.trim() ? { password: password.trim() } : {}),
          level,
          ket,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal menyimpan data user.");
        setSaving(false);
        return;
      }
      setSaving(false);
      onSaved();
      onClose();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat menyimpan user.");
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tambah-user-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-login-enter max-h-[92vh] flex flex-col">
        {/* Header matching reference */}
        <div className="px-6 pt-5 pb-3 border-b border-slate-100 flex items-center justify-end gap-3 shrink-0">
          <h2
            id="tambah-user-dialog-title"
            className="flex-1 flex items-center justify-end gap-2 text-xl sm:text-2xl font-normal text-slate-600 pr-4"
          >
            <CheckSquare className="w-5 h-5 text-slate-500 stroke-[2]" />
            <span>{isEdit ? "Edit User Pengguna" : "Tambah User Pengguna"}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 sm:px-10 py-4 text-xs">
          {errorMsg && (
            <div className="mb-4 px-4 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
              {errorMsg}
            </div>
          )}

          {loadingInit ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span>Memuat data organisasi...</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {/* Nama Pengguna * */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-center gap-2 md:gap-6 py-3">
                <label
                  htmlFor="user-nm-pengguna"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Nama Pengguna <span className="text-sky-600">*</span>
                </label>
                <input
                  id="user-nm-pengguna"
                  name="nm_pengguna"
                  type="text"
                  required
                  value={nmPengguna}
                  onChange={(e) => setNmPengguna(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>

              {/* Bidang * */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-center gap-2 md:gap-6 py-3">
                <label
                  htmlFor="user-kd-bidang"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Bidang <span className="text-sky-600">*</span>
                </label>
                <select
                  id="user-kd-bidang"
                  name="kd_bidang"
                  required
                  value={kdBidang}
                  onChange={(e) => setKdBidang(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                >
                  {bidangList.length === 0 && <option value="">-- Pilih Bidang --</option>}
                  {bidangList.map((b) => (
                    <option key={b.kd_bidang} value={b.kd_bidang}>
                      {b.kd_bidang} - {b.nm_bidang}
                    </option>
                  ))}
                </select>
              </div>

              {/* Unit * */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-center gap-2 md:gap-6 py-3">
                <label
                  htmlFor="user-kd-unit"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Unit <span className="text-sky-600">*</span>
                </label>
                <select
                  id="user-kd-unit"
                  name="kd_unit"
                  required
                  value={kdUnit}
                  onChange={(e) => setKdUnit(e.target.value)}
                  disabled={loadingUnits}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:bg-slate-50"
                >
                  {unitList.length === 0 && (
                    <option value="">{loadingUnits ? "Memuat..." : "-- Pilih Unit --"}</option>
                  )}
                  {unitList.map((u) => (
                    <option key={u.kd_unit} value={u.kd_unit}>
                      {u.kd_unit} - {u.nm_unit}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sub Unit * */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-center gap-2 md:gap-6 py-3">
                <label
                  htmlFor="user-kd-sub"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Sub Unit <span className="text-sky-600">*</span>
                </label>
                <select
                  id="user-kd-sub"
                  name="kd_sub"
                  required
                  value={kdSub}
                  onChange={(e) => setKdSub(e.target.value)}
                  disabled={loadingSubs}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:bg-slate-50"
                >
                  {subUnitList.length === 0 && (
                    <option value="">{loadingSubs ? "Memuat..." : "-- Pilih Sub Unit --"}</option>
                  )}
                  {subUnitList.map((s) => (
                    <option key={s.kd_sub} value={s.kd_sub}>
                      {s.kd_sub} - {s.nm_sub_unit}
                    </option>
                  ))}
                </select>
              </div>

              {/* UPB * */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-center gap-2 md:gap-6 py-3">
                <label
                  htmlFor="user-kd-upb"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  UPB <span className="text-sky-600">*</span>
                </label>
                <select
                  id="user-kd-upb"
                  name="kd_upb"
                  required
                  value={kdUpb}
                  onChange={(e) => setKdUpb(e.target.value)}
                  disabled={loadingUpbs}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 disabled:bg-slate-50"
                >
                  {upbList.length === 0 && (
                    <option value="">{loadingUpbs ? "Memuat..." : "-- Pilih UPB --"}</option>
                  )}
                  {upbList.map((u) => (
                    <option key={u.kd_upb} value={u.kd_upb}>
                      {u.kd_upb} - {u.nm_upb}
                    </option>
                  ))}
                </select>
              </div>

              {/* Group Menu * */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-center gap-2 md:gap-6 py-3">
                <label
                  htmlFor="user-id-grup"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Group Menu <span className="text-sky-600">*</span>
                </label>
                <select
                  id="user-id-grup"
                  name="id_grup"
                  required
                  value={idGrup}
                  onChange={(e) => setIdGrup(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                >
                  {groups.map((g) => (
                    <option key={g.id_grup} value={g.id_grup}>
                      {g.id_grup} - {g.nm_grup}
                    </option>
                  ))}
                </select>
              </div>

              {/* Username * & Password side-by-side */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-center gap-2 md:gap-6 py-3">
                <label
                  htmlFor="user-username"
                  className="font-semibold text-slate-600 md:text-right"
                >
                  Username <span className="text-sky-600">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <input
                    id="user-username"
                    name="username"
                    type="text"
                    required
                    autoComplete="off"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                  <label
                    htmlFor="user-password"
                    className="font-semibold text-slate-600 sm:pl-6 sm:text-right whitespace-nowrap"
                  >
                    Password {!isEdit && <span className="text-sky-600">*</span>}
                  </label>
                  <div className="relative">
                    <input
                      id="user-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required={!isEdit}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isEdit ? "Kosongkan jika tidak diubah" : ""}
                      className="w-full pl-3 pr-9 py-2 rounded-md border border-slate-300 bg-white text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Level User (2x2 radio grid matching reference) */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-start gap-2 md:gap-6 py-3.5">
                <div className="font-semibold text-slate-600 md:text-right pt-0.5">
                  Level User
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 max-w-md pt-1">
                  <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="level"
                      value="1"
                      checked={level === "1"}
                      onChange={(e) => setLevel(e.target.value)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>Admin</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="level"
                      value="3"
                      checked={level === "3"}
                      onChange={(e) => setLevel(e.target.value)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>Operator Sub Unit</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="level"
                      value="2"
                      checked={level === "2"}
                      onChange={(e) => setLevel(e.target.value)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>Operator Unit</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="level"
                      value="4"
                      checked={level === "4"}
                      onChange={(e) => setLevel(e.target.value)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <span>Operator UPB</span>
                  </label>
                </div>
              </div>

              {/* Action Buttons: Simpan (Blue) & Batal (Red) */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] items-center gap-2 md:gap-6 pt-4 pb-2">
                <div className="hidden md:block" />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                  >
                    {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan"}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#ff2b55] hover:bg-[#e11d48] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
