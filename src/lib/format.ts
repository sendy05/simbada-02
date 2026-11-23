export function formatRupiah(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatRupiahShort(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "Rp 0";
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000_000) {
    return `Rp ${(num / 1_000_000_000_000).toFixed(2).replace(".", ",")} T`;
  }
  if (abs >= 1_000_000_000) {
    return `Rp ${(num / 1_000_000_000).toFixed(2).replace(".", ",")} M`;
  }
  if (abs >= 1_000_000) {
    return `Rp ${(num / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
  }
  return formatRupiah(num);
}

export function formatNumber(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "0";
  return new Intl.NumberFormat("id-ID").format(num);
}

export function formatTanggal(val: string | Date | null | undefined): string {
  if (!val) return "-";
  const d = typeof val === "string" ? new Date(val) : val;
  if (Number.isNaN(d.getTime())) return String(val);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatKondisi(kondisi: string | number | null | undefined): {
  label: string;
  color: string;
} {
  const k = String(kondisi ?? "").trim().toUpperCase();
  if (k === "1" || k === "B" || k === "BAIK") {
    return { label: "Baik", color: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (k === "2" || k === "KB" || k === "RR" || k === "KURANG BAIK" || k === "RUSAK RINGAN") {
    return { label: "Kurang Baik", color: "bg-amber-50 text-amber-700 border-amber-200" };
  }
  if (k === "3" || k === "RB" || k === "RUSAK BERAT") {
    return { label: "Rusak Berat", color: "bg-rose-50 text-rose-700 border-rose-200" };
  }
  return { label: k || "-", color: "bg-slate-50 text-slate-600 border-slate-200" };
}

export function formatStatusAset(status: number | string | null | undefined): {
  label: string;
  color: string;
} {
  const s = Number(status ?? 0);
  if (s === 0 || s === 1) {
    return { label: "Aktif", color: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (s === 2) {
    return { label: "Mutasi", color: "bg-sky-50 text-sky-700 border-sky-200" };
  }
  if (s === 3) {
    return { label: "Dihapuskan", color: "bg-rose-50 text-rose-700 border-rose-200" };
  }
  return { label: `Status ${s}`, color: "bg-slate-50 text-slate-600 border-slate-200" };
}

export function getLevelLabel(level: string | null | undefined): string {
  switch (String(level ?? "").trim()) {
    case "1":
      return "Kabupaten / BPKPAD";
    case "2":
      return "SKPD / Unit";
    case "3":
      return "Sub Unit";
    case "4":
      return "UPB / Sekolah";
    default:
      return "Unit";
  }
}
