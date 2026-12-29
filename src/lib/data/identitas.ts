/**
 * Identitas pengguna yang login: pemetaan baris pegawai ke tipe `Pengguna`,
 * baris hak akses ke `HakAkses`, dan keputusan boleh tidaknya membuka halaman
 * atau menjalankan aksi. Fungsi murni, dipakai `src/lib/sesi.ts` dan
 * `src/lib/auth.ts`, dan diuji tanpa database.
 */
import { LABEL_MENU, LABEL_ROLE, bolehBuka } from "@/lib/alur/akses";
import type { Kalender } from "@/lib/alur/kalender";
import {
  MENU_DIATUR,
  ROLE,
  TIM,
  type HakAkses,
  type KunciMenu,
  type Pengguna,
  type Role,
  type Tim,
} from "@/lib/alur/tipe";

/** Kolom pegawai yang dibutuhkan untuk membentuk `Pengguna`. */
export type BarisPegawai = {
  id: number;
  nama: string;
  jabatan: string | null;
  role: Role;
  admin: boolean;
  aktif: boolean;
  wajibGantiSandi: boolean;
  tim: { nama: string } | null;
  penunjukan: { jabatan: "ppk" | "ppspm" | "bendahara" } | null;
};

/** Hasil membaca sesi login. Hanya `aktif` yang boleh memakai aplikasi. */
export type Identitas =
  | { status: "tanpa-sesi" }
  | { status: "ditolak"; alasan: AlasanTolak }
  | {
      status: "aktif";
      pegawaiId: number;
      pengguna: Pengguna;
      username: string;
      wajibGantiSandi: boolean;
    };

/**
 * Data sesi yang dikirim ke peramban untuk semua halaman aplikasi: pengguna
 * sendiri, hak akses (matriks lengkap hanya untuk Administrator), kalender
 * kerja, dan daftar pratinjau role (hanya di mode pengembangan).
 */
export type IdentitasKlien = {
  pengguna: Pengguna;
  hakAkses: HakAkses;
  kalender: Kalender;
  /** Pengguna yang bisa dipratinjau. Kosong di build produksi. */
  pratinjau: Pengguna[];
};

/**
 * Hak akses yang dikirim ke peramban. Administrator (yang mengatur matriks di
 * Panel Admin) mendapat matriks lengkap; pengguna lain hanya baris role-nya.
 */
export function hakAksesUntukKlien(pengguna: Pengguna, hakAkses: HakAkses, lengkap = false): HakAkses {
  if (pengguna.admin || lengkap) return hakAkses;
  return Object.fromEntries(
    ROLE.map((r) => [r, r === pengguna.role ? hakAkses[r] : []]),
  ) as HakAkses;
}

export type AlasanTolak = "tanpa-pegawai" | "nonaktif";

export const PESAN_TOLAK: Record<AlasanTolak, string> = {
  "tanpa-pegawai": "Akun ini belum terhubung ke data pegawai. Hubungi Administrator.",
  nonaktif: "Akun Anda sudah dinonaktifkan. Hubungi Administrator bila ini keliru.",
};

/** Alasan akun tidak boleh memakai aplikasi, atau `null` bila boleh. */
export function alasanTolak(pegawai: { aktif: boolean } | null): AlasanTolak | null {
  if (!pegawai) return "tanpa-pegawai";
  if (!pegawai.aktif) return "nonaktif";
  return null;
}

function timSah(nama: string | undefined): nama is Tim {
  return (TIM as readonly string[]).includes(nama ?? "");
}

/**
 * Baris pegawai menjadi `Pengguna`. `id` berisi id pegawai (sebagai string),
 * dan penanda penunjukan hanya diisi bila benar, seperti data dummy.
 */
export function kePengguna(p: BarisPegawai): Pengguna {
  const jabatan = p.penunjukan?.jabatan;
  return {
    id: String(p.id),
    nama: p.nama,
    jabatan: p.jabatan ?? "",
    role: p.role,
    ...(timSah(p.tim?.nama) && { tim: p.tim!.nama as Tim }),
    ...(jabatan === "ppk" && { ppk: true }),
    ...(jabatan === "ppspm" && { ppspm: true }),
    ...(jabatan === "bendahara" && { bendahara: true }),
    ...(p.admin && { admin: true }),
  };
}

export function keIdentitas(
  user: { username: string | null } | null,
  pegawai: BarisPegawai | null,
): Identitas {
  if (!user) return { status: "tanpa-sesi" };
  const alasan = alasanTolak(pegawai);
  if (alasan || !pegawai) return { status: "ditolak", alasan: alasan ?? "tanpa-pegawai" };
  return {
    status: "aktif",
    pegawaiId: pegawai.id,
    pengguna: kePengguna(pegawai),
    username: user.username ?? "",
    wajibGantiSandi: pegawai.wajibGantiSandi,
  };
}

/** Menu di database memakai garis bawah (`serah_terima`), di kode tanda hubung. */
const MENU_DARI_DB: Record<string, (typeof MENU_DIATUR)[number]> = {
  dashboard: "dashboard",
  register: "register",
  serah_terima: "serah-terima",
  lacak: "lacak",
};

/** Baris tabel hak_akses_menu menjadi `HakAkses`. Role tanpa baris = tanpa menu. */
export function keHakAkses(baris: readonly { role: Role; menu: string }[]): HakAkses {
  const hasil = Object.fromEntries(ROLE.map((r) => [r, [] as KunciMenu[]])) as HakAkses;
  for (const role of ROLE) {
    const menu = new Set(
      baris.filter((b) => b.role === role).map((b) => MENU_DARI_DB[b.menu]),
    );
    hasil[role] = MENU_DIATUR.filter((m) => menu.has(m));
  }
  return hasil;
}

/** Keputusan untuk satu permintaan halaman atau aksi. */
export type Keputusan =
  | { jenis: "login" }
  | { jenis: "akun-ditolak"; alasan: AlasanTolak }
  | { jenis: "ganti-sandi" }
  | { jenis: "menu-ditolak"; menu: KunciMenu }
  | { jenis: "boleh" };

/**
 * Urutan pemeriksaan: sesi, status pegawai, kewajiban ganti kata sandi, lalu
 * hak menu (bila `menu` diisi).
 */
export function putuskan(
  identitas: Identitas,
  hakAkses: HakAkses,
  menu?: KunciMenu,
): Keputusan {
  if (identitas.status === "tanpa-sesi") return { jenis: "login" };
  if (identitas.status === "ditolak") return { jenis: "akun-ditolak", alasan: identitas.alasan };
  if (identitas.wajibGantiSandi) return { jenis: "ganti-sandi" };
  if (menu && !bolehBuka(identitas.pengguna, hakAkses, menu)) {
    return { jenis: "menu-ditolak", menu };
  }
  return { jenis: "boleh" };
}

/** Pesan untuk server action yang ditolak. */
export function pesanKeputusan(k: Exclude<Keputusan, { jenis: "boleh" }>, role?: Role): string {
  switch (k.jenis) {
    case "login":
      return "Sesi berakhir. Silakan login ulang.";
    case "akun-ditolak":
      return PESAN_TOLAK[k.alasan];
    case "ganti-sandi":
      return "Ganti kata sandi awal Anda dulu sebelum memakai ARUNA.";
    case "menu-ditolak":
      return role
        ? `Menu ${LABEL_MENU[k.menu]} tidak dibuka untuk role ${LABEL_ROLE[role]}.`
        : `Anda tidak punya akses ke menu ${LABEL_MENU[k.menu]}.`;
  }
}

/**
 * Berkas yang boleh dikirim ke halaman Lacak SPJ (dibatasi di server):
 * - `diri`: pelaksana bukan Administrator, hanya berkas miliknya.
 * - `tim`: PJ bukan Administrator, berkas timnya dan anggota timnya.
 * - `semua`: role lain dan Administrator.
 * Sejalan dengan `tampilanLacak` di src/lib/alur/lacak.ts.
 */
export function lingkupLacak(pengguna: Pick<Pengguna, "role" | "admin">): "diri" | "tim" | "semua" {
  if (pengguna.admin) return "semua";
  if (pengguna.role === "pelaksana") return "diri";
  if (pengguna.role === "pj") return "tim";
  return "semua";
}
