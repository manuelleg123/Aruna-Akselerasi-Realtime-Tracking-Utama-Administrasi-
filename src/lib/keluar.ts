import { authClient } from "@/lib/auth-client";

/** Pesan bila tombol Keluar gagal: sesi di perangkat ini masih berlaku. */
export const PESAN_GAGAL_KELUAR =
  "Gagal keluar. Anda masih masuk di perangkat ini. Periksa koneksi lalu coba lagi.";

/** Hasil `authClient.signOut()`: gagal bisa lewat `error` tanpa melempar. */
type HasilSignOut = { error?: unknown } | null | undefined;

export type DepKeluar = {
  signOut: () => Promise<HasilSignOut>;
  /** Pindah dengan muat ulang penuh. */
  pindah: (tujuan: string) => void;
};

const BAWAAN: DepKeluar = {
  signOut: () => authClient.signOut(),
  pindah: (tujuan) => window.location.replace(tujuan),
};

/**
 * Mencoba logout. `true` hanya bila server mengakhiri sesinya. Gagal dengan
 * dua cara dianggap sama: galat dilempar (mis. jaringan putus) atau jawaban
 * `{ error }` tanpa melempar (server menjawab 4xx atau 5xx).
 */
export async function cobaKeluar(signOut: DepKeluar["signOut"] = BAWAAN.signOut): Promise<boolean> {
  try {
    const hasil = await signOut();
    return !hasil?.error;
  } catch {
    return false;
  }
}

/**
 * Tombol Keluar: logout, lalu pindah ke `tujuan` dengan muat ulang penuh.
 * Muat ulang penuh membuang semua halaman yang tersimpan di peramban (Cache
 * Components menyimpan halaman yang pernah dibuka, termasuk tampilan pengguna
 * sebelumnya), jadi di komputer yang dipakai bersama tidak ada yang tersisa.
 *
 * Bila logout gagal, halaman TIDAK dipindah dan hasilnya `false`: sesi di
 * perangkat ini masih berlaku, jadi pemanggil menampilkan `PESAN_GAGAL_KELUAR`
 * dan mengaktifkan kembali tombolnya.
 */
export async function keluarDanMuatUlang(
  tujuan = "/login",
  dep: DepKeluar = BAWAAN,
): Promise<boolean> {
  if (!(await cobaKeluar(dep.signOut))) return false;
  dep.pindah(tujuan);
  return true;
}

/**
 * Setelah ganti kata sandi: logout, lalu SELALU pindah ke `tujuan` (/login
 * dengan pesan berhasil), karena kata sandinya sudah berganti. Bila logout
 * gagal, sesi baru yang dibuat `revokeOtherSessions` masih aktif di perangkat
 * ini sampai kedaluwarsa; pengguna tetap dibawa ke /login. Hasilnya `true`
 * bila logout berhasil.
 */
export async function keluarSetelahGantiSandi(tujuan: string, dep: DepKeluar = BAWAAN): Promise<boolean> {
  const berhasil = await cobaKeluar(dep.signOut);
  dep.pindah(tujuan);
  return berhasil;
}
