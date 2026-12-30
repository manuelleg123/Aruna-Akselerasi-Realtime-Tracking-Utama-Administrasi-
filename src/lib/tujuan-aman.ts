/**
 * Tujuan setelah login atau ganti kata sandi, dari `callbackURL`. Hanya path
 * internal yang diterima agar tidak bisa dipakai untuk open redirect. Bawaannya
 * alamat awal "/", yang mengarahkan sesuai role.
 */
export function tujuanAman(nilai: string | null | undefined, bawaan = "/"): string {
  if (nilai && nilai.startsWith("/") && !nilai.startsWith("//") && !nilai.startsWith("/\\")) {
    return nilai;
  }
  return bawaan;
}

/** Halaman yang tidak masuk akal sebagai tujuan setelah masuk. */
const BUKAN_TUJUAN = ["/login", "/ganti-sandi"];

/**
 * Tujuan setelah login: `callbackURL` yang aman, kecuali /login dan
 * /ganti-sandi (dengan query atau subpath apa pun), yang diganti "/". Alamat
 * awal "/" mengarahkan ke menu pertama yang boleh dibuka (src/app/page.tsx).
 */
export function tujuanSetelahMasuk(nilai: string | null | undefined): string {
  const tujuan = tujuanAman(nilai);
  const path = tujuan.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  return BUKAN_TUJUAN.some((b) => path === b || path.startsWith(`${b}/`)) ? "/" : tujuan;
}

/** Kunci pesan di /login. Teksnya tetap di kode (src/lib/pesan-login.ts). */
export const PESAN_SANDI_DIGANTI = "sandi-diganti";

/**
 * Alamat /login setelah kata sandi berhasil diganti: membawa pesan berhasil
 * dan halaman yang semula dibuka, supaya setelah masuk lagi pengguna sampai di sana.
 */
export function alamatLoginSetelahGantiSandi(callbackURL: string | null | undefined): string {
  const q = new URLSearchParams({
    pesan: PESAN_SANDI_DIGANTI,
    callbackURL: tujuanSetelahMasuk(callbackURL),
  });
  return `/login?${q.toString()}`;
}
