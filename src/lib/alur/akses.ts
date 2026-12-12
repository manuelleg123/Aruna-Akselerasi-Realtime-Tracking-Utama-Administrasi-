import { MENU_DIATUR, type HakAkses, type KunciMenu, type Role } from "./tipe";

export const LABEL_ROLE: Record<Role, string> = {
  admin: "Administrator",
  pengelola: "Pengelola keuangan",
  kasubbag: "Pejabat pengawas",
  kepala: "Pimpinan",
  pj: "Penanggung jawab kegiatan",
  pelaksana: "Pelaksana perjalanan dinas",
};

export const LABEL_MENU: Record<KunciMenu, string> = {
  dashboard: "Dashboard",
  register: "Daftar Pengajuan Berkas",
  "serah-terima": "Serah Terima",
  lacak: "Lacak SPJ",
  admin: "Panel Admin",
};

/** Menu Administrator: tetap, tidak bisa diubah. */
export const MENU_ADMIN: readonly KunciMenu[] = ["admin", "dashboard", "register", "lacak"];

/** Lacak SPJ selalu terbuka: setiap pegawai bisa menjadi pelaksana perjalanan dinas. */
export const MENU_TERKUNCI: KunciMenu = "lacak";

export const HAK_AKSES_BAWAAN: HakAkses = {
  pengelola: ["dashboard", "register", "serah-terima", "lacak"],
  kasubbag: ["dashboard", "register", "serah-terima", "lacak"],
  kepala: ["dashboard", "register", "lacak"],
  pj: ["lacak"],
  pelaksana: ["lacak"],
};

/** Menu yang boleh dibuka sebuah role, dalam urutan tampil di sidebar. */
export function menuDiizinkan(role: Role, hakAkses: HakAkses): KunciMenu[] {
  if (role === "admin") return [...MENU_ADMIN];
  return MENU_DIATUR.filter((m) => m === MENU_TERKUNCI || hakAkses[role].includes(m));
}

export function bolehBuka(role: Role, hakAkses: HakAkses, menu: KunciMenu): boolean {
  return menuDiizinkan(role, hakAkses).includes(menu);
}
