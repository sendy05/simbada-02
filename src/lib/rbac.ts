import { query } from "./db";
import type { SessionUser } from "./session";
import {
  ROLE_CAPABILITIES,
  getRoleCapability,
  type NavGroup,
  type NavItem,
  type RoleCapability,
} from "./roles";

export {
  ROLE_CAPABILITIES,
  getRoleCapability,
  type NavGroup,
  type NavItem,
  type RoleCapability,
};

const LEGACY_URL_TO_ROUTE: Record<string, string> = {
  prov: "/master/organisasi?tab=provinsi",
  kabupaten: "/master/organisasi?tab=kabupaten",
  bidang: "/master/organisasi?tab=bidang",
  unit: "/master/organisasi?tab=unit",
  sub_unit: "/master/organisasi?tab=sub_unit",
  upb: "/master/organisasi?tab=upb",
  ruangan: "/master/ruangan",
  akun1: "/master/kode-barang?tab=akun1",
  akun2: "/master/kode-barang?tab=akun2",
  akun3: "/master/kode-barang?tab=akun3",
  akun4: "/master/kode-barang?tab=akun4",
  akun5: "/master/kode-barang?tab=akun5",
  rkbu: "/perencanaan/rkbmd",
  rkpbu: "/perencanaan/rkpbmd",
  pengadaan: "/pengadaan/daftar",
  modal: "/pengadaan/modal",
  kib_a: "/kib/a",
  kib_b: "/kib/b",
  kib_c: "/kib/c",
  kib_d: "/kib/d",
  kib_e: "/kib/e",
  kib_f: "/kib/f",
  kib_g: "/kib/g",
  hapus_kib_a: "/penghapusan?kib=a",
  hapus_kib_b: "/penghapusan?kib=b",
  hapus_kib_c: "/penghapusan?kib=c",
  hapus_kib_d: "/penghapusan?kib=d",
  hapus_kib_e: "/penghapusan?kib=e",
  hapus_kib_f: "/penghapusan?kib=f",
  cetak_usulan_hapus: "/penghapusan?tab=usulan",
  cetak_hapus: "/penghapusan?tab=sk",
  mutasi_kib_a: "/mutasi?kib=a",
  mutasi_kib_b: "/mutasi?kib=b",
  mutasi_kib_c: "/mutasi?kib=c",
  mutasi_kib_d: "/mutasi?kib=d",
  mutasi_kib_e: "/mutasi?kib=e",
  mutasi_kib_f: "/mutasi?kib=f",
  verifikasi_mutasi: "/mutasi?tab=verifikasi",
  dmb: "/laporan?jenis=dmb",
  rmb: "/laporan?jenis=rmb",
  reklas: "/mutasi?tab=reklas",
  kib: "/laporan?jenis=kib",
  bi: "/laporan?jenis=bi",
  cetak_kir: "/laporan?jenis=kir",
  dp: "/penyusutan?tab=daftar",
  rp: "/penyusutan?tab=rekap",
  rekap_aset: "/laporan?jenis=rekap_aset",
  rekap_perskpd: "/laporan?jenis=rekap_perskpd",
  bi_aset_lainya: "/laporan?jenis=aset_lainnya",
  rekap_bulanan: "/laporan?jenis=rekap_bulanan",
  ba_aset: "/laporan?jenis=rekon_bulanan",
  ba_aset_semester: "/laporan?jenis=rekon_semester",
  ba_rekon_skpd: "/laporan?jenis=rekon_neraca",
  laporan_ebmd_skpd: "/laporan?jenis=ebmd",
  laporan_ebmd_skpdsem: "/laporan?jenis=ebmd_semester",
  penerimaan: "/persediaan/penerimaan",
  pengeluaran: "/persediaan/pengeluaran",
  distribusi: "/persediaan/pengeluaran?tab=distribusi",
  stock_opname: "/persediaan/stock-opname",
  saldo_persediaan: "/persediaan/stock-opname?tab=saldo_awal",
  non_apbd: "/persediaan/stock-opname?tab=non_apbd",
  lap_persediaan: "/laporan?jenis=persediaan",
  rkp_persediaan: "/laporan?jenis=rekap_persediaan",
  kartu_barang: "/laporan?jenis=kartu_barang",
  ctk_persediaan: "/laporan?jenis=rekap_persediaan",
  verifikasi_keluar: "/persediaan/pengeluaran?tab=verifikasi",
  ubah_kon_kibb: "/perubahan-kondisi?kib=b",
  ubah_kon_kibc: "/perubahan-kondisi?kib=c",
  ubah_kon_kibd: "/perubahan-kondisi?kib=d",
  ubah_kon_kibe: "/perubahan-kondisi?kib=e",
  usul_hapus_kibb: "/penghapusan?tab=usulan&kib=b",
  usul_hapus_kibc: "/penghapusan?tab=usulan&kib=c",
  usul_hapus_kibd: "/penghapusan?tab=usulan&kib=d",
  usul_hapus_kibe: "/penghapusan?tab=usulan&kib=e",
  verifikasi_spm: "/verifikasi-spm?tahap=1",
  verifikasi_spm_3: "/verifikasi-spm?tahap=2",
  verifikasi_spm_2: "/verifikasi-spm?tahap=3",
  modul: "/utilitas/grup-menu?tab=modul",
  grup: "/utilitas/grup-menu",
  user: "/utilitas/users",
  ttd: "/utilitas/ttd",
  posting_laporan: "/utilitas/posting",
  online: "/utilitas/users?tab=online",
};

const PAGE_GROUP_META: Record<
  string,
  { label: string; icon: string; order: number; placement: "sidebar" | "topbar" }
> = {
  C: { label: "Perencanaan", icon: "ClipboardList", order: 1, placement: "sidebar" },
  V: { label: "Rekonsiliasi SPM", icon: "ShieldCheck", order: 2, placement: "sidebar" },
  D: { label: "Pengadaan", icon: "ShoppingCart", order: 3, placement: "sidebar" },
  M: { label: "Persediaan", icon: "Package", order: 4, placement: "sidebar" },
  E: { label: "Pencatatan", icon: "Landmark", order: 5, placement: "sidebar" },
  F: { label: "Penghapusan", icon: "Trash2", order: 6, placement: "sidebar" },
  G: { label: "Mutasi Aset", icon: "ArrowLeftRight", order: 7, placement: "sidebar" },
  H: { label: "Reklas Aset", icon: "RefreshCw", order: 8, placement: "sidebar" },
  I: { label: "Buku Inventaris", icon: "FileSpreadsheet", order: 9, placement: "sidebar" },
  J: { label: "Mutasi Barang", icon: "FileBarChart", order: 10, placement: "sidebar" },
  K: { label: "Penyusutan", icon: "TrendingDown", order: 11, placement: "sidebar" },
  L: { label: "Laporan Akhir", icon: "Scale", order: 12, placement: "sidebar" },
  N: { label: "Perubahan Kondisi", icon: "Wrench", order: 13, placement: "sidebar" },
  O: { label: "Usul Penghapusan", icon: "FileWarning", order: 14, placement: "sidebar" },
  A: { label: "Master Lokasi", icon: "Building2", order: 15, placement: "topbar" },
  B: { label: "Master Akun", icon: "Layers", order: 16, placement: "topbar" },
  U: { label: "Pengaturan", icon: "Settings", order: 17, placement: "topbar" },
};

function mapLegacyUrl(url: string | null): string {
  if (!url) return "/";
  const m = url.trim().match(/modul=([a-zA-Z0-9_]+)/);
  if (!m) return "/";
  const mod = m[1];
  const isCetak = url.includes("aksi=cetak");
  if (mod === "modal" && isCetak) return "/laporan?jenis=pengadaan";
  if (mod === "rkbu" && isCetak) return "/laporan?jenis=perencanaan";
  return LEGACY_URL_TO_ROUTE[mod] ?? "/";
}

export async function getAuthorizedMenuForGroup(idGrup: string): Promise<NavGroup[]> {
  const { rows } = await query<{
    kode: string;
    modul: string;
    page_id: string;
    url: string;
  }>(
    `SELECT DISTINCT ON (o.kode, o.page_id) o.kode, o.modul, o.page_id, o.url
     FROM otori_menu_new o
     WHERE o.id_grup = $1
     ORDER BY o.kode, o.page_id, o.id DESC`,
    [idGrup]
  );

  const grouped = new Map<string, NavItem[]>();
  const seenHref = new Set<string>();

  for (const r of rows) {
    const pid = (r.page_id || "").trim().toUpperCase();
    if (!PAGE_GROUP_META[pid]) continue;
    const href = mapLegacyUrl(r.url);
    const dedupKey = `${pid}:${href}:${r.modul?.trim()}`;
    if (seenHref.has(dedupKey)) continue;
    seenHref.add(dedupKey);
    if (!grouped.has(pid)) grouped.set(pid, []);
    grouped.get(pid)!.push({
      kode: (r.kode || "").trim(),
      label: (r.modul || "").trim(),
      href,
      pageId: pid,
    });
  }

  // Ensure R K P B M D (C02) is available in Perencanaan menu whenever the group has R K B M D (C01)
  const perencanaanItems = grouped.get("C");
  if (perencanaanItems && !perencanaanItems.some((it) => it.href === "/perencanaan/rkpbmd")) {
    perencanaanItems.push({
      kode: "C02",
      label: "R K P B M D",
      href: "/perencanaan/rkpbmd",
      pageId: "C",
    });
  }

  const result: NavGroup[] = [];
  for (const [pid, items] of grouped.entries()) {
    const meta = PAGE_GROUP_META[pid];
    items.sort((a, b) => a.kode.localeCompare(b.kode));
    result.push({
      id: pid,
      label: meta.label,
      icon: meta.icon,
      placement: meta.placement,
      items,
    });
  }

  result.sort((a, b) => PAGE_GROUP_META[a.id].order - PAGE_GROUP_META[b.id].order);
  return result;
}

export function buildUpbScope(
  user: SessionUser,
  columnExpr: string,
  params: unknown[],
  requestedUpb?: string | null
): string | null {
  if (user.level === "4" && user.kd_upb) {
    params.push(user.kd_upb.trim());
    return `${columnExpr} = $${params.length}`;
  }
  if (user.level === "3" && user.kd_sub) {
    params.push(`${user.kd_sub.trim()}%`);
    return `${columnExpr} LIKE $${params.length}`;
  }
  if (user.level === "2" && user.kd_unit) {
    if (requestedUpb && requestedUpb.startsWith(user.kd_unit.trim())) {
      params.push(`${requestedUpb.trim()}%`);
      return `${columnExpr} LIKE $${params.length}`;
    }
    params.push(`${user.kd_unit.trim()}%`);
    return `${columnExpr} LIKE $${params.length}`;
  }
  if (requestedUpb && requestedUpb.trim() !== "") {
    params.push(`${requestedUpb.trim()}%`);
    return `${columnExpr} LIKE $${params.length}`;
  }
  return null;
}

export function buildSkpdScope(
  user: SessionUser,
  columnExpr: string,
  params: unknown[],
  requestedSkpd?: string | null
): string | null {
  if (user.level !== "1" && user.kd_skpd) {
    params.push(`${user.kd_skpd.trim()}%`);
    return `${columnExpr} LIKE $${params.length}`;
  }
  if (requestedSkpd && requestedSkpd.trim() !== "") {
    params.push(`${requestedSkpd.trim()}%`);
    return `${columnExpr} LIKE $${params.length}`;
  }
  return null;
}
