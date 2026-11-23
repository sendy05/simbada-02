"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Shield } from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { ROLE_CAPABILITIES } from "@/lib/roles";

interface ModulRow {
  kode: string;
  modul: string;
  page_id: string;
  url: string;
}

export default function GrupMenuPage() {
  const { capability } = useAppContext();
  const [selectedGroup, setSelectedGroup] = useState("01");
  const [groups, setGroups] = useState<{ id_grup: string; nm_grup: string }[]>([]);
  const [modules, setModules] = useState<ModulRow[]>([]);
  const [enabledSet, setEnabledSet] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (grupId: string) => {
    setLoading(true);
    const res = await fetch(`/api/utilitas?section=grup_menu&id_grup=${grupId}`);
    if (res.ok) {
      const json = await res.json();
      setGroups(json.groups || []);
      setModules(json.modules || []);
      setEnabledSet(new Set(json.enabledCodes || []));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load(selectedGroup);
  }, [selectedGroup, load]);

  const toggleMenu = async (kode: string) => {
    if (!capability.canManageGroups) return;
    const currentlyEnabled = enabledSet.has(kode);
    const nextEnabled = !currentlyEnabled;

    setEnabledSet((prev) => {
      const copy = new Set(prev);
      if (nextEnabled) copy.add(kode);
      else copy.delete(kode);
      return copy;
    });

    await fetch("/api/utilitas", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "grup_menu",
        id_grup: selectedGroup,
        kode,
        enabled: nextEnabled,
      }),
    });
  };

  // Group modules by page_id
  const grouped = modules.reduce<Record<string, ModulRow[]>>((acc, m) => {
    const pid = (m.page_id || "").trim();
    if (!acc[pid]) acc[pid] = [];
    acc[pid].push(m);
    return acc;
  }, {});

  const roleInfo = ROLE_CAPABILITIES[selectedGroup];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Matriks Role & Otorisasi Menu (U01 / U02)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Konfigurasi langsung tabel <code className="font-mono">admin_grup</code> ×{" "}
          <code className="font-mono">modul</code> → <code className="font-mono">otori_menu_new</code> di PostgreSQL
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Role Selector */}
        <div className="lg:col-span-4 space-y-2">
          {groups.map((g) => {
            const active = g.id_grup === selectedGroup;
            return (
              <button
                key={g.id_grup}
                onClick={() => setSelectedGroup(g.id_grup)}
                className={`w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between ${
                  active
                    ? "bg-slate-900 text-white border-slate-900 shadow-md"
                    : "bg-white text-slate-800 border-slate-200 hover:border-emerald-400"
                }`}
              >
                <div>
                  <div className="text-xs font-bold">
                    {g.id_grup} • {g.nm_grup}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 line-clamp-1 ${
                      active ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {ROLE_CAPABILITIES[g.id_grup]?.description || ""}
                  </div>
                </div>
                <Shield className={`w-4 h-4 shrink-0 ${active ? "text-emerald-400" : "text-slate-300"}`} />
              </button>
            );
          })}
        </div>

        {/* Right Module Checkboxes */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Hak Akses Menu: {roleInfo?.nm_grup || selectedGroup}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{roleInfo?.description}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              {enabledSet.size} / {modules.length} Modul Aktif
            </span>
          </div>

          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-600" />
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(grouped)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([pid, list]) => (
                  <div key={pid} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                      Kelompok Menu {pid}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {list.map((m) => {
                        const code = (m.kode || "").trim();
                        const checked = enabledSet.has(code);
                        return (
                          <button
                            key={code}
                            type="button"
                            disabled={!capability.canManageGroups}
                            onClick={() => toggleMenu(code)}
                            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-xs transition ${
                              checked
                                ? "bg-emerald-50/70 border-emerald-300 text-emerald-950 font-semibold"
                                : "bg-slate-50/50 border-slate-200 text-slate-500 hover:bg-slate-100"
                            } disabled:cursor-default`}
                          >
                            <div
                              className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                checked
                                  ? "bg-emerald-600 border-emerald-600 text-white"
                                  : "bg-white border-slate-300"
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </div>
                            <span className="font-mono text-[10px] text-slate-400">{code}</span>
                            <span className="truncate">{m.modul}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
