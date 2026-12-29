import { MENU_DIATUR, type HakAkses, type KunciMenu, type Pengguna, type Role } from "./tipe";

export const LABEL_ROLE: Record<Role, string> = {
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
  referensi: "Data Referensi",
  admin: "Panel Admin",
};

/** Jabatan yang ditunjuk dari pengguna Pengelola keuangan: satu orang per jabatan, tidak boleh dirangkap. */
export const JABATAN = ["ppk", "ppspm", "bendahara"] as const;
export type Jabatan = (typeof JABATAN)[number];
export const LABEL_JABATAN: Record<Jabatan, string> = {
  ppk: "PPK",
  ppspm: "PPSPM",
  bendahara: "Bendahara",
};

/** Label penunjukan Administrator (bukan role). */
export const LABEL_ADMIN = "Administrator";

/** Paling banyak dua pegawai yang ditunjuk sebagai Administrator. */
export const BATAS_ADMIN = 2;

/** Menu tambahan untuk Administrator, di atas menu role asal. Tetap, tidak bisa diubah. */
export const MENU_ADMIN: readonly KunciMenu[] = ["admin", "referensi", "dashboard", "register", "lacak"];

/** Role yang selalu boleh membuka Data Referensi (Kasubbag Umum), selain Administrator. */
export const ROLE_REFERENSI: Role = "kasubbag";

/** Lacak SPJ selalu terbuka: setiap pegawai bisa menjadi pelaksana perjalanan dinas. */
export const MENU_TERKUNCI: KunciMenu = "lacak";

export const HAK_AKSES_BAWAAN: HakAkses = {
  pengelola: ["dashboard", "register", "serah-terima", "lacak"],
  kasubbag: ["dashboard", "register", "serah-terima", "lacak"],
  kepala: ["dashboard", "register", "lacak"],
  pj: ["lacak"],
  pelaksana: ["lacak"],
};

type PemegangAkses = Pick<Pengguna, "role" | "admin">;

/**
 * Data Referensi (kegiatan dan distrik tujuan): Kasubbag Umum dan
 * Administrator. Haknya tetap di kode seperti Panel Admin, bukan lewat matriks
 * hak akses, jadi tidak bisa dibuka atau ditutup dari Panel Admin.
 */
export function bolehKelolaReferensi(pengguna: PemegangAkses): boolean {
  return pengguna.role === ROLE_REFERENSI || pengguna.admin === true;
}

/**
 * Menu yang boleh dibuka seorang pengguna: menu role-nya dari matriks hak
 * akses, Data Referensi untuk Kasubbag Umum dan Administrator, ditambah menu
 * Administrator bila ia ditunjuk sebagai admin. Urutan tampil di sidebar
 * diatur `KELOMPOK_MENU` (src/config/navigasi.ts).
 */
export function menuDiizinkan(pengguna: PemegangAkses, hakAkses: HakAkses): KunciMenu[] {
  const dariRole = MENU_DIATUR.filter(
    (m) => m === MENU_TERKUNCI || hakAkses[pengguna.role].includes(m),
  );
  const referensi: KunciMenu[] = bolehKelolaReferensi(pengguna) ? ["referensi"] : [];
  if (!pengguna.admin) return [...dariRole, ...referensi];
  return [
    ...MENU_DIATUR.filter((m) => dariRole.includes(m) || MENU_ADMIN.includes(m)),
    ...referensi,
    "admin",
  ];
}

export function bolehBuka(pengguna: PemegangAkses, hakAkses: HakAkses, menu: KunciMenu): boolean {
  return menuDiizinkan(pengguna, hakAkses).includes(menu);
}
